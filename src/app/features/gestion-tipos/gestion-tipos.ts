import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { TiposService, TiposResponse, Pagina } from '../../core/services/tipos.service';
import { apiError } from '../../core/services/api-error';
import { ExitoService } from '../../core/services/exito.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-gestion-tipos',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmDialog],
  templateUrl: './gestion-tipos.html',
  styleUrl: './gestion-tipos.css'
})
export class GestionTipos implements OnInit {
  private service = inject(TiposService);
  private exito = inject(ExitoService);
  resultado = signal<Pagina<TiposResponse> | null>(null);
  cargando = signal(false);
  error = signal('');
  filtro = ''; estado = 'activos'; pagina = 1;
  
  // Formulario con el campo SW (Con Documento)
  formItem = signal<{ id: number | null; nombre: string; sw: boolean } | null>(null);
  errorModal = signal('');
  confirmacion = signal<{ mensaje: string; accion: () => Observable<unknown>; alTerminar: () => void } | null>(null);
  procesando = signal(false);

  ngOnInit(): void { this.cargar(); }

  cargar(pagina = this.pagina) {
    this.cargando.set(true);
    this.service.buscar(this.filtro.trim(), this.estado, pagina).subscribe({
      next: r => {
        if (!r.contenido.length && r.paginas > 0 && pagina > r.paginas) { this.cargar(r.paginas); return; }
        this.pagina = r.pagina; this.resultado.set(r); this.error.set(''); this.cargando.set(false);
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

  abrirNuevo() { this.errorModal.set(''); this.formItem.set({ id: null, nombre: '', sw: false }); }
  editar(item: TiposResponse) { this.errorModal.set(''); this.formItem.set({ id: item.codtipo, nombre: item.nombre, sw: item.sw === 1 }); }
  cerrarModal() { if (!this.procesando()) this.formItem.set(null); }

  guardar() {
    const f = this.formItem()!;
    if (!f.nombre.trim()) { this.errorModal.set('El nombre es obligatorio.'); return; }
    const payload = { nombre: f.nombre.trim(), sw: f.sw ? 1 : 0 };
    const msg = f.id ? '¿Seguro de modificar el tipo?' : '¿Seguro de guardar el tipo?';
    this.confirmar(msg, () => {
      return f.id ? this.service.update(f.id, payload) : this.service.create(payload);
    }, () => this.formItem.set(null));
  }

  eliminar(item: TiposResponse) { this.confirmar('¿Seguro de eliminar el tipo?', () => this.service.delete(item.codtipo)); }
  habilitar(item: TiposResponse) { this.confirmar('¿Seguro de habilitar el tipo?', () => this.service.habilitar(item.codtipo)); }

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