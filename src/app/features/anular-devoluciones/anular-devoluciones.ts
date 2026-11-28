import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { DevolucionesService, DevolucionResponse, Pagina } from '../../core/services/devoluciones.service';
import { apiError } from '../../core/services/api-error';
import { ExitoService } from '../../core/services/exito.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';


@Component({
  selector: 'app-anular-devoluciones',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmDialog],
  templateUrl: './anular-devoluciones.html',
  styleUrl: '../gestion-devoluciones/gestion-devoluciones.css'
})
export class AnularDevoluciones implements OnInit {
  private service = inject(DevolucionesService);
  private exito = inject(ExitoService);

  resultado = signal<Pagina<DevolucionResponse> | null>(null);
  cargando = signal(false);
  error = signal('');

  filtro = '';
  filtroFini = '';
  filtroFfin = '';
  estado = 'activos';
  pagina = 1;

  seleccionada: DevolucionResponse | null = null;

  confirmacion = signal<{ mensaje: string; accion: () => Observable<unknown> } | null>(null);
  procesando = signal(false);

  ngOnInit(): void { this.cargar(); }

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
        this.seleccionada = r.contenido.find(d => d.codd === this.seleccionada?.codd) ?? null;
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

  seleccionar(d: DevolucionResponse) { this.seleccionada = d; }

  anular(d: DevolucionResponse, event: Event) {
    event.stopPropagation();
    this.confirmacion.set({
      mensaje: `¿Seguro de anular la devolución Nro. ${d.codd}? Los ejemplares volverán a figurar como prestados.`,
      accion: () => this.service.anular(d.codd)
    });
  }

  aceptarConfirmacion() {
    const c = this.confirmacion();
    if (!c || this.procesando()) return;
    this.procesando.set(true);
    c.accion().subscribe({
      next: () => { this.procesando.set(false); this.confirmacion.set(null); this.exito.mostrar(); this.cargar(); },
      error: e => { this.procesando.set(false); this.confirmacion.set(null); this.error.set(apiError(e)); this.cargar(); }
    });
  }
  cancelarConfirmacion() { if (!this.procesando()) this.confirmacion.set(null); }
}
