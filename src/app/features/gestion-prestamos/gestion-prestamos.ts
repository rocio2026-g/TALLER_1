import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { PrestamosService, PrestamoResponse, Pagina, PersonaCiResponse, PrestamoRequest } from '../../core/services/prestamos.service';
import { EjemplaresService, EjemplaresResponse } from '../../core/services/ejemplares.service';
import { Authservice } from '../../core/auth/authservice';
import { apiError } from '../../core/services/api-error';
import { ExitoService } from '../../core/services/exito.service';
import { fechaLocal } from '../../core/services/util';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-gestion-prestamos',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmDialog],
  templateUrl: './gestion-prestamos.html',
  styleUrl: './gestion-prestamos.css'
})
export class GestionPrestamos implements OnInit {
  private service = inject(PrestamosService);
  private exito = inject(ExitoService);
  private ejemplaresService = inject(EjemplaresService);
  auth = inject(Authservice);

  fechaHoy = new Date();

  resultado = signal<Pagina<PrestamoResponse> | null>(null);
  cargando = signal(false);
  error = signal('');

  filtro = '';
  filtroFini = '';
  filtroFfin = '';
  estado = 'activos';
  pagina = 1;

  prestamoSeleccionado: PrestamoResponse | null = null;

  // Ícono V: datos para mostrar en diálogo de ver préstamo
  infoPrestamo = signal<{ etiqueta: string; valor: string }[] | null>(null);

  formItem = signal<{
    ci: number | null;
    persona: PersonaCiResponse | null;
    tipopres: number;
    fini: string;
    ffin: string;
    ejemplaresSeleccionados: { codinv: number, titulo: string }[];
  } | null>(null);

  ejemplaresLibres = signal<EjemplaresResponse[]>([]);
  personasDisponibles = signal<PersonaCiResponse[]>([]);
  buscandoEjemplares = signal(false);

  errorModal = signal('');
  confirmacion = signal<{ mensaje: string; accion: () => Observable<unknown>; alTerminar: () => void } | null>(null);
  procesando = signal(false);

  ngOnInit(): void {
    this.cargar();
  }


  cargar(pagina = this.pagina) {
    if (this.filtroFini && this.filtroFfin && this.filtroFfin < this.filtroFini) {
      this.error.set('La fecha fin no puede ser anterior a la fecha inicio.');
      return;
    }
    this.cargando.set(true);
    this.service.buscar({ filtro: this.filtro.trim(), estado: this.estado, desde: this.filtroFini, hasta: this.filtroFfin }, pagina).subscribe({
      next: r => {
        if (!r.contenido.length && r.paginas > 0 && pagina > r.paginas) { this.cargar(r.paginas); return; }
        this.pagina = r.pagina;
        this.resultado.set(r);
        // Refresca [DETALLE DE PRÉSTAMO] con los datos nuevos (o lo limpia si ya no está en la página)
        this.prestamoSeleccionado = r.contenido.find(p => p.codp === this.prestamoSeleccionado?.codp) ?? null;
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

  seleccionarPrestamo(p: PrestamoResponse) {
    this.prestamoSeleccionado = p;
  }

  verPrestamo(p: PrestamoResponse) {
    this.infoPrestamo.set([
      { etiqueta: 'Cod. Pres.', valor: String(p.codp) },
      { etiqueta: 'Fecha', valor: p.fecha ? new Date(p.fecha).toLocaleDateString() : '-' },
      { etiqueta: 'Estudiante', valor: `${p.persona} (${p.ci})` },
      { etiqueta: 'F. Inicio', valor: p.fini ? new Date(p.fini).toLocaleDateString() : '-' },
      { etiqueta: 'F. Fin', valor: p.ffin ? new Date(p.ffin).toLocaleDateString() : '-' },
      { etiqueta: 'Tipo Pres.', valor: p.tipopres === 1 ? 'Domicilio' : 'Sala' },
      { etiqueta: 'Estado', valor: p.estado === 1 ? 'Activo' : 'Anulado' },
      { etiqueta: 'Ejemplares', valor: p.ejemplares?.length?.toString() || '0' }
    ]);
  }

  cerrarInfoPrestamo() { this.infoPrestamo.set(null); }

  abrirNuevo() {
    this.errorModal.set('');
    this.cargarCombos();
    const hoy = new Date();
    const enUnaSemana = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 7);
    this.fechaHoy = hoy;
    this.formItem.set({
      ci: null, persona: null, tipopres: 1, fini: fechaLocal(hoy), ffin: fechaLocal(enUnaSemana),
      ejemplaresSeleccionados: [{ codinv: 0, titulo: '' }]
    });
  }

  cerrarModal() { if (!this.procesando()) this.formItem.set(null); }

  /** Antes solo se cargaba la primera página de personas y de ejemplares (10), así que faltaban opciones. */
  cargarCombos() {
    this.service.personas().subscribe({
      next: lista => this.personasDisponibles.set(lista),
      error: e => this.errorModal.set(apiError(e))
    });
    this.buscandoEjemplares.set(true);
    this.ejemplaresService.libres().subscribe({
      next: lista => { this.ejemplaresLibres.set(lista); this.buscandoEjemplares.set(false); },
      error: e => { this.errorModal.set(apiError(e)); this.buscandoEjemplares.set(false); }
    });
  }

  buscarPersona() {
    // Se ejecuta tras actualizar f.ci (ngModelChange)
    queueMicrotask(() => {
      const f = this.formItem();
      if (!f) return;
      const p = this.personasDisponibles().find(x => x.ci === Number(f.ci)) ?? null;
      this.formItem.update(prev => prev ? { ...prev, persona: p } : prev);
    });
  }

  agregarFilaEjemplar() {
    this.formItem.update(f => f ? { ...f, ejemplaresSeleccionados: [...f.ejemplaresSeleccionados, { codinv: 0, titulo: '' }] } : f);
  }

  quitarFilaEjemplar(index: number) {
    this.formItem.update(f => {
      if (!f) return f;
      const nuevos = [...f.ejemplaresSeleccionados];
      nuevos.splice(index, 1);
      return { ...f, ejemplaresSeleccionados: nuevos };
    });
  }

  cambiarEjemplar(index: number, codinv: number) {
    this.formItem.update(f => {
      if (!f) return f;
      const nuevos = [...f.ejemplaresSeleccionados];
      const lib = this.ejemplaresLibres().find(e => e.codinv === Number(codinv));
      nuevos[index] = { codinv: Number(codinv), titulo: lib ? lib.titulo : '' };
      return { ...f, ejemplaresSeleccionados: nuevos };
    });
  }

  /** Un mismo ejemplar no puede elegirse en dos filas. */
  yaSeleccionado(codinv: number, fila: number): boolean {
    return !!this.formItem()?.ejemplaresSeleccionados.some((e, i) => i !== fila && e.codinv === codinv);
  }

  guardar() {
    const f = this.formItem()!;
    if (!f.ci || !f.persona) { this.errorModal.set('Debe seleccionar un estudiante.'); return; }
    if (!f.fini || !f.ffin) { this.errorModal.set('Debe indicar la fecha inicio y la fecha fin.'); return; }
    if (f.ffin < f.fini) { this.errorModal.set('La fecha fin no puede ser anterior a la fecha inicio.'); return; }
    if (f.ejemplaresSeleccionados.length === 0) { this.errorModal.set('Debe seleccionar al menos un ejemplar.'); return; }

    const ids = f.ejemplaresSeleccionados.map(e => e.codinv).filter(id => id > 0);
    if (ids.length !== f.ejemplaresSeleccionados.length) { this.errorModal.set('Debe seleccionar un ejemplar válido en cada fila.'); return; }
    if (new Set(ids).size !== ids.length) { this.errorModal.set('Hay ejemplares repetidos.'); return; }

    const payload: PrestamoRequest = { ci: Number(f.ci), tipopres: Number(f.tipopres), fini: f.fini, ffin: f.ffin, codinvs: ids };
    this.confirmar('¿Seguro de registrar este préstamo?', () => this.service.create(payload), () => this.formItem.set(null));
  }

  anular(item: PrestamoResponse, event: Event) {
    event.stopPropagation();
    this.confirmar('¿Seguro de anular este préstamo? (Los libros volverán a estar disponibles)', () => this.service.anular(item.codp));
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
