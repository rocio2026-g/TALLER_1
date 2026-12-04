import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { DevolucionesService } from '../../core/services/devoluciones.service';
import { PrestamosService, PrestamoResponse, Pagina } from '../../core/services/prestamos.service';
import { apiError } from '../../core/services/api-error';
import { ExitoService } from '../../core/services/exito.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';


@Component({
  selector: 'app-gestion-devoluciones',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmDialog],
  templateUrl: './gestion-devoluciones.html',
  styleUrl: './gestion-devoluciones.css'
})
export class GestionDevoluciones implements OnInit {
  private service = inject(DevolucionesService);
  private exito = inject(ExitoService);
  private prestamosService = inject(PrestamosService);

  resultado = signal<Pagina<PrestamoResponse> | null>(null);
  cargando = signal(false);
  error = signal('');

  filtro = '';
  filtroFini = '';
  filtroFfin = '';
  filtroCodinv: number | null = null;          // [5] búsqueda por número de inventario
  filtroEstado: 'prestados' | 'devueltos' = 'prestados';
  pagina = 1;

  prestamoSeleccionado: PrestamoResponse | null = null;
  ejemplaresSeleccionados: number[] = [];

  // Ícono V: datos para mostrar en diálogo de ver devolución
  infoDevolucion = signal<{ etiqueta: string; valor: string }[] | null>(null);

  confirmacion = signal<{ mensaje: string; accion: () => Observable<unknown>; alTerminar: () => void } | null>(null);
  procesando = signal(false);

  ngOnInit(): void {
    this.cargar();
  }

  /**
   * Prestados = préstamos activos con ejemplares pendientes; Devueltos = préstamos activos ya devueltos por completo.
   * Antes "Devueltos" listaba todos los préstamos y los demás filtros solo se aplicaban a la página actual.
   */
  cargar(pagina = this.pagina) {
    if (this.filtroFini && this.filtroFfin && this.filtroFfin < this.filtroFini) {
      this.error.set('La fecha fin no puede ser anterior a la fecha inicio.');
      return;
    }
    this.cargando.set(true);
    this.prestamosService.buscar({
      filtro: this.filtro.trim(), estado: 'activos', desde: this.filtroFini, hasta: this.filtroFfin,
      situacion: this.filtroEstado, codinv: this.filtroCodinv
    }, pagina).subscribe({
      next: r => {
        if (!r.contenido.length && r.paginas > 0 && pagina > r.paginas) { this.cargar(r.paginas); return; }
        this.pagina = r.pagina;
        this.resultado.set(r);
        const sigue = r.contenido.find(p => p.codp === this.prestamoSeleccionado?.codp) ?? null;
        if (sigue?.codp !== this.prestamoSeleccionado?.codp) this.ejemplaresSeleccionados = [];
        this.prestamoSeleccionado = sigue;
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
    this.ejemplaresSeleccionados = [];
  }

  verDevolucion(p: PrestamoResponse) {
    this.infoDevolucion.set([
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

  cerrarInfoDevolucion() { this.infoDevolucion.set(null); }

  anularDevolucion(p: PrestamoResponse, event: Event) {
    event.stopPropagation();
    this.confirmacion.set({
      mensaje: `¿Seguro que desea anular la devolución Nro. ${p.codp}?`,
      accion: () => this.service.anular(p.codp),
      alTerminar: () => {}
    });
  }

  toggleEjemplar(codinv: number, event: Event) {
    const isChecked = (event.target as HTMLInputElement).checked;
    this.ejemplaresSeleccionados = isChecked
      ? [...new Set([...this.ejemplaresSeleccionados, codinv])]
      : this.ejemplaresSeleccionados.filter(id => id !== codinv);
  }

  guardarDevolucion() {
    if (!this.prestamoSeleccionado || this.ejemplaresSeleccionados.length === 0) {
      this.error.set('Debe seleccionar al menos un ejemplar para devolver.');
      return;
    }
    const payload = { codp: this.prestamoSeleccionado.codp, codinvs: [...this.ejemplaresSeleccionados] };
    this.confirmar('¿Seguro de registrar esta devolución?', () => this.service.create(payload), () => {
      this.ejemplaresSeleccionados = [];
    });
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
      error: e => { this.procesando.set(false); this.confirmacion.set(null); this.error.set(apiError(e)); this.cargar(); }
    });
  }
  cancelarConfirmacion() { if (!this.procesando()) this.confirmacion.set(null); }
}
