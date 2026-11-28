import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, forkJoin } from 'rxjs';
import { EjemplaresService, EjemplaresResponse } from '../../core/services/ejemplares.service';
import { TextosService, TextosResponse } from '../../core/services/textos.service';
import { AreasService, AreasResponse } from '../../core/services/areas.service';
import { EditorialesService, EditorialesResponse } from '../../core/services/editoriales.service';
import { TiposService, TiposResponse } from '../../core/services/tipos.service';
import { apiError } from '../../core/services/api-error';
import { ExitoService } from '../../core/services/exito.service';
import { todasLasPaginas } from '../../core/services/util';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-gestion-ejemplares',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmDialog],
  templateUrl: './gestion-ejemplares.html',
  styleUrl: './gestion-ejemplares.css'
})
export class GestionEjemplares implements OnInit {
  private ejemplaresService = inject(EjemplaresService);
  private exito = inject(ExitoService);
  private textosService = inject(TextosService);
  private areasService = inject(AreasService);
  private editorialesService = inject(EditorialesService);
  private tiposService = inject(TiposService);

  // --- COMBOS ---
  areas = signal<AreasResponse[]>([]);
  editoriales = signal<EditorialesResponse[]>([]);
  tipos = signal<TiposResponse[]>([]);

  // --- SECCIÓN 1: TEXTOS (CATÁLOGO) ---
  textos = signal<TextosResponse[]>([]);
  textoSeleccionado: TextosResponse | null = null;
  filtroTexto = '';
  filtroEditorial: number | null = null;
  filtroArea: number | null = null;
  filtroTipo: number | null = null;
  estadoTexto = 'activos';

  paginaTextoActual = 1;
  totalPaginasTexto = 0;
  totalRegistrosTexto = 0;

  // --- SECCIÓN 2: EJEMPLARES (DETALLE) ---
  ejemplares = signal<EjemplaresResponse[]>([]);
  estadoEjemplar = 'activos';

  paginaEjemplarActual = 1;
  totalPaginasEjemplar = 0;
  totalRegistrosEjemplar = 0;

  // --- MODALES ---
  formEjemplar = signal<{ cantidad: number } | null>(null);
  formCodigo = signal<{ anterior: number; nuevo: number | null } | null>(null);
  errorModal = signal('');
  error = signal('');

  confirmacion = signal<{ mensaje: string; accion: () => Observable<unknown>; alTerminar: () => void } | null>(null);
  procesando = signal(false);

  ngOnInit(): void {
    this.cargarCombos();
    this.buscarTextos();
  }

  cargarCombos() {
    forkJoin({
      areas: todasLasPaginas(p => this.areasService.buscar('', 'activos', p)),
      editoriales: todasLasPaginas(p => this.editorialesService.buscar('', 'activos', p)),
      tipos: todasLasPaginas(p => this.tiposService.buscar('', 'activos', p))
    }).subscribe({
      next: r => {
        this.areas.set(r.areas);
        this.editoriales.set(r.editoriales);
        this.tipos.set(r.tipos);
      },
      error: e => this.error.set(apiError(e))
    });
  }

  // ==========================================
  // LÓGICA DE TEXTOS
  // ==========================================
  buscarTextos(pagina = 1) {
    const filtros = { filtro: this.filtroTexto.trim(), estado: this.estadoTexto, code: this.filtroEditorial, coda: this.filtroArea, codtipo: this.filtroTipo };
    this.textosService.buscar(filtros, pagina).subscribe({
      next: r => {
        this.textos.set(r.contenido);
        this.paginaTextoActual = r.pagina;
        this.totalPaginasTexto = r.paginas;
        this.totalRegistrosTexto = r.total;
        this.error.set('');
      },
      error: e => this.error.set(apiError(e))
    });
  }

  get paginasTexto(): number[] {
    return this.generarPaginas(this.paginaTextoActual, this.totalPaginasTexto);
  }

  seleccionarTexto(texto: TextosResponse) {
    this.textoSeleccionado = texto;
    this.ejemplares.set([]);
    this.cargarEjemplares(1);
  }

  // ==========================================
  // LÓGICA DE EJEMPLARES
  // ==========================================
  /** Antes se pedía la lista general y se filtraba la página por codt en el navegador (faltaban ejemplares). */
  cargarEjemplares(pagina = this.paginaEjemplarActual) {
    if (!this.textoSeleccionado) return;
    this.ejemplaresService.buscar('', this.estadoEjemplar, pagina, this.textoSeleccionado.codt).subscribe({
      next: r => {
        if (!r.contenido.length && r.paginas > 0 && pagina > r.paginas) { this.cargarEjemplares(r.paginas); return; }
        this.ejemplares.set(r.contenido);
        this.paginaEjemplarActual = r.pagina;
        this.totalPaginasEjemplar = r.paginas;
        this.totalRegistrosEjemplar = r.total;
        this.error.set('');
      },
      error: e => this.error.set(apiError(e))
    });
  }

  get paginasEjemplar(): number[] {
    return this.generarPaginas(this.paginaEjemplarActual, this.totalPaginasEjemplar);
  }

  // ==========================================
  // ACCIONES DE EJEMPLARES
  // ==========================================
  abrirNuevoEjemplar() {
    if (!this.textoSeleccionado) return;
    this.errorModal.set('');
    this.formEjemplar.set({ cantidad: 1 });
  }

  abrirModificar(e: EjemplaresResponse) {
    this.errorModal.set('');
    this.formCodigo.set({ anterior: e.codinv, nuevo: null });
  }

  cerrarModal() {
    if (this.procesando()) return;
    this.formEjemplar.set(null);
    this.formCodigo.set(null);
  }

  guardarEjemplares() {
    const f = this.formEjemplar();
    const texto = this.textoSeleccionado;
    if (!f || !texto) return;
    if (!f.cantidad || f.cantidad < 1 || f.cantidad > 50) {
      this.errorModal.set('La cantidad debe estar entre 1 y 50.');
      return;
    }
    this.confirmar(`¿Seguro de guardar ${f.cantidad} ejemplar(es)?`,
      () => this.ejemplaresService.create({ codt: texto.codt, cantidad: f.cantidad }),
      () => this.formEjemplar.set(null));
  }

  guardarCodigo() {
    const f = this.formCodigo();
    if (!f) return;
    if (!f.nuevo || f.nuevo < 1) {
      this.errorModal.set('Ingrese un Nro. de inventario válido.');
      return;
    }
    const nuevo = f.nuevo;
    this.confirmar('¿Seguro de modificar el Nro. de inventario?',
      () => this.ejemplaresService.cambiarCodigo(f.anterior, nuevo),
      () => this.formCodigo.set(null));
  }

  eliminarEjemplar(e: EjemplaresResponse) {
    this.confirmar('¿Seguro de dar de baja este ejemplar?', () => this.ejemplaresService.delete(e.codinv));
  }

  habilitarEjemplar(e: EjemplaresResponse) {
    this.confirmar('¿Seguro de habilitar este ejemplar?', () => this.ejemplaresService.habilitar(e.codinv));
  }


  private confirmar(mensaje: string, peticion: () => Observable<unknown>, alTerminar: () => void = () => {}) {
    this.confirmacion.set({ mensaje, accion: peticion, alTerminar });
  }

  aceptarConfirmacion() {
    const c = this.confirmacion();
    if (!c || this.procesando()) return;
    this.procesando.set(true);
    const enModal = !!(this.formEjemplar() || this.formCodigo());
    c.accion().subscribe({
      next: () => { this.procesando.set(false); this.confirmacion.set(null); c.alTerminar(); this.exito.mostrar(); this.cargarEjemplares(); },
      error: e => { this.procesando.set(false); this.confirmacion.set(null); (enModal ? this.errorModal : this.error).set(apiError(e)); this.cargarEjemplares(); }
    });
  }
  cancelarConfirmacion() { if (!this.procesando()) this.confirmacion.set(null); }

  private generarPaginas(pagina: number, total: number): number[] {
    const inicio = Math.max(1, Math.min(pagina - 2, total - 4));
    return Array.from({ length: Math.min(5, total) }, (_, i) => inicio + i);
  }
}
