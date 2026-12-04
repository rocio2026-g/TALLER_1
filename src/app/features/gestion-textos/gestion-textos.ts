import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, forkJoin, of, switchMap } from 'rxjs';
import { TextosService, TextosResponse, TextosRequest, Pagina } from '../../core/services/textos.service';
import { AreasService, AreasResponse } from '../../core/services/areas.service';
import { EditorialesService, EditorialesResponse } from '../../core/services/editoriales.service';
import { TiposService, TiposResponse } from '../../core/services/tipos.service';
import { AutoresService, AutoresResponse } from '../../core/services/autores.service';
import { apiError } from '../../core/services/api-error';
import { ExitoService } from '../../core/services/exito.service';
import { fechaLocal, todasLasPaginas } from '../../core/services/util';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';

interface FormTexto {
  id: number | null; titulo: string; resumen: string; isbn: string; edicion: number | null; fechapub: string;
  coda: number | null; code: number | null; codtipo: number | null; autorIds: number[];
  archivo: File | null; documActual: string | null;
}

@Component({
  selector: 'app-gestion-textos',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmDialog],
  templateUrl: './gestion-textos.html',
  styleUrl: './gestion-textos.css'
})
export class GestionTextos implements OnInit {
  private service = inject(TextosService);
  private exito = inject(ExitoService);
  private areasService = inject(AreasService);
  private editorialesService = inject(EditorialesService);
  private tiposService = inject(TiposService);
  private autoresService = inject(AutoresService);

  areas = signal<AreasResponse[]>([]);
  editoriales = signal<EditorialesResponse[]>([]);
  tipos = signal<TiposResponse[]>([]);
  autores = signal<AutoresResponse[]>([]);

  resultado = signal<Pagina<TextosResponse> | null>(null);
  cargando = signal(false);
  error = signal('');

  filtro = '';
  filtroEditorial: number | null = null;
  filtroArea: number | null = null;
  filtroTipo: number | null = null;
  estado = 'activos';
  pagina = 1;

  formItem = signal<FormTexto | null>(null);
  autorParaAgregar: number | null = null;

  errorModal = signal('');
  confirmacion = signal<{ mensaje: string; accion: () => Observable<unknown>; alTerminar: () => void } | null>(null);
  procesando = signal(false);
  // Ícono V: datos para mostrar en diálogo de ver texto
  infoTexto = signal<{ etiqueta: string; valor: string }[] | null>(null);

  ngOnInit(): void {
    this.cargarCombos();
    this.cargar();
  }


  cargarCombos() {
    forkJoin({
      areas: todasLasPaginas(p => this.areasService.buscar('', 'activos', p)),
      editoriales: todasLasPaginas(p => this.editorialesService.buscar('', 'activos', p)),
      tipos: todasLasPaginas(p => this.tiposService.buscar('', 'activos', p)),
      autores: todasLasPaginas(p => this.autoresService.buscar('', 'activos', p))
    }).subscribe({
      next: r => {
        this.areas.set(r.areas);
        this.editoriales.set(r.editoriales);
        this.tipos.set(r.tipos);
        this.autores.set(r.autores);
      },
      error: e => this.error.set(apiError(e))
    });
  }


  cargar(pagina = this.pagina) {
    this.cargando.set(true);
    const filtros = { filtro: this.filtro.trim(), estado: this.estado, code: this.filtroEditorial, coda: this.filtroArea, codtipo: this.filtroTipo };
    this.service.buscar(filtros, pagina).subscribe({
      next: r => {
        if (!r.contenido.length && r.paginas > 0 && pagina > r.paginas) { this.cargar(r.paginas); return; }
        this.pagina = r.pagina;
        this.resultado.set(r);
        this.error.set('');
        this.cargando.set(false);
      },
      error: e => { this.error.set(apiError(e)); this.cargando.set(false); }
    });
  }

  filtrar() { this.cargar(1); }

  get paginas(): number[] {
    const total = this.resultado()?.paginas ?? 0;
    const inicio = Math.max(1, Math.min(this.pagina - 2, total - 4));
    return Array.from({ length: Math.min(5, total) }, (_, i) => inicio + i);
  }

  tieneDocumento(t: TextosResponse): boolean { return t.tipos.some(x => !!x.docum); }

  abrirNuevo() {
    this.errorModal.set('');
    this.autorParaAgregar = null;
    this.formItem.set({
      id: null, titulo: '', resumen: '', isbn: '', edicion: 1, fechapub: fechaLocal(),
      coda: null, code: null, codtipo: null, autorIds: [], archivo: null, documActual: null
    });
  }

  editar(item: TextosResponse) {
    this.errorModal.set('');
    this.autorParaAgregar = null;
    const tipo = item.tipos?.[0] ?? null;
    this.formItem.set({
      id: item.codt, titulo: item.titulo, resumen: item.resumen ?? '', isbn: item.isbn ?? '', edicion: item.edicion,
      fechapub: item.fechapub ?? '', coda: item.coda, code: item.code, codtipo: tipo?.codtipo ?? null,
      autorIds: item.autores?.map(a => a.coda) || [], archivo: null, documActual: tipo?.docum ?? null
    });
  }

  cerrarModal() { if (!this.procesando()) this.formItem.set(null); }

  /** [Tipo] con Radio Button (B-10.1). */
  seleccionarTipo(codtipo: number) {
    this.formItem.update(f => f ? { ...f, codtipo, archivo: null } : f);
  }

  tipoSeleccionadoPideDocumento(f: FormTexto): boolean {
    return this.tipos().find(t => t.codtipo === f.codtipo)?.sw === 1;
  }

  onFileChange(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0] || null;
    this.formItem.update(f => f ? { ...f, archivo: file } : f);
  }

  getNombreAutor(id: number): string {
    const a = this.autores().find(x => x.coda === id);
    return a ? [a.ap, a.am].filter(Boolean).join(' ') + ', ' + a.nombre : `Autor ${id}`;
  }

  agregarAutor() {
    const coda = Number(this.autorParaAgregar);
    if (!coda) return;
    this.formItem.update(f => f && !f.autorIds.includes(coda) ? { ...f, autorIds: [...f.autorIds, coda] } : f);
    this.autorParaAgregar = null;
  }

  quitarAutor(id: number) {
    this.formItem.update(f => f ? { ...f, autorIds: f.autorIds.filter(a => a !== id) } : f);
  }

  verDocumento(item: TextosResponse) {
    const tipoConDoc = item.tipos.find(t => t.docum);
    if (tipoConDoc) window.open(this.service.urlDocumento(item.codt, tipoConDoc.codtipo), '_blank');
  }

  verTexto(item: TextosResponse) {
    const autores = (item.autores || []).map(a => a.nombre).join(', ');
    const tipos = (item.tipos || []).map(t => t.nombre).join(', ');
    this.infoTexto.set([
      { etiqueta: 'TÍTULO', valor: item.titulo },
      { etiqueta: 'ÁREA', valor: item.area },
      { etiqueta: 'EDITORIAL', valor: item.editorial },
      { etiqueta: 'TIPOS', valor: tipos },
      { etiqueta: 'AUTORES', valor: autores || '-' },
      { etiqueta: 'ISBN', valor: item.isbn || '-' },
      { etiqueta: 'EDICIÓN', valor: item.edicion ? String(item.edicion) : '-' },
      { etiqueta: 'FECHA PUBLICACIÓN', valor: item.fechapub || '-' },
      { etiqueta: 'ESTADO', valor: item.estado === 1 ? 'Activo' : 'Baja' },
      { etiqueta: 'CÓDIGO', valor: String(item.codt) }
    ]);
  }

  cerrarInfoTexto() { this.infoTexto.set(null); }

  guardar() {
    const f = this.formItem()!;
    if (!f.titulo.trim() || !f.coda || !f.code || !f.codtipo) {
      this.errorModal.set('Título, Área, Editorial y Tipo son obligatorios.');
      return;
    }
    if (this.tipoSeleccionadoPideDocumento(f) && !f.archivo && !f.documActual) {
      this.errorModal.set('Este tipo requiere subir el documento digital.');
      return;
    }

    const payload: TextosRequest = {
      titulo: f.titulo.trim(), resumen: f.resumen.trim(), isbn: f.isbn.trim(), edicion: f.edicion ?? 1, fechapub: f.fechapub,
      coda: f.coda, code: f.code, autorIds: f.autorIds, tipoIds: [f.codtipo]
    };
    const codtipo = f.codtipo;
    const archivo = this.tipoSeleccionadoPideDocumento(f) ? f.archivo : null;

    this.confirmar(f.id ? '¿Seguro de modificar el texto?' : '¿Seguro de guardar el texto?', () =>
      (f.id ? this.service.update(f.id, payload) : this.service.create(payload)).pipe(
        // El documento digital se sube después de guardar (antes el archivo elegido nunca se enviaba).
        switchMap(t => archivo ? this.service.subirDocumento(t.codt, codtipo, archivo) : of(t))
      ),
      () => this.formItem.set(null));
  }

  eliminar(item: TextosResponse) {
    this.confirmar('¿Seguro de eliminar el texto?', () => this.service.delete(item.codt));
  }

  habilitar(item: TextosResponse) {
    this.confirmar('¿Seguro de habilitar el texto?', () => this.service.habilitar(item.codt));
  }

  private confirmar(mensaje: string, peticion: () => Observable<unknown>, alTerminar: () => void = () => {}) {
    this.confirmacion.set({ mensaje, accion: peticion, alTerminar });
  }

  aceptarConfirmacion() {
    const c = this.confirmacion();
    if (!c || this.procesando()) return;
    this.procesando.set(true);
    c.accion().subscribe({
      next: () => { this.procesando.set(false); this.confirmacion.set(null); c.alTerminar(); this.exito.mostrar(); this.cargar(); },
      error: e => { this.procesando.set(false); this.confirmacion.set(null); (this.formItem() ? this.errorModal : this.error).set(apiError(e)); this.cargar(); }
    });
  }
  cancelarConfirmacion() { if (!this.procesando()) this.confirmacion.set(null); }
}
