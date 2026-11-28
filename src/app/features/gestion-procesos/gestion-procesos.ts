import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { ProcesosService, ProcesosResponse } from '../../core/services/procesos.service';
import { apiError } from '../../core/services/api-error';
import { ExitoService } from '../../core/services/exito.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-gestion-procesos',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmDialog],
  templateUrl: './gestion-procesos.html',
  styleUrl: './gestion-procesos.css'
})
export class GestionProcesos implements OnInit {
  private service = inject(ProcesosService);
  private exito = inject(ExitoService);
  
  lista = signal<ProcesosResponse[]>([]);
  cargando = signal(false);
  error = signal('');
  
  formItem = signal<{ id: number | null; nombre: string; enlace: string; estado: number } | null>(null);
  errorModal = signal('');
  confirmacion = signal<{ mensaje: string; accion: () => Observable<unknown>; alTerminar: () => void } | null>(null);
  procesando = signal(false);

  ngOnInit(): void {
    this.cargar();
  }

  cargar() {
    this.cargando.set(true);
    this.service.getAll().subscribe({
      next: r => { this.lista.set(r); this.error.set(''); this.cargando.set(false); },
      error: e => { this.error.set(apiError(e)); this.cargando.set(false); }
    });
  }

  abrirNuevo() {
    this.errorModal.set('');
    this.formItem.set({ id: null, nombre: '', enlace: '', estado: 1 });
  }

  editar(item: ProcesosResponse) {
    this.errorModal.set('');
    this.formItem.set({ id: item.codp, nombre: item.nombre, enlace: item.enlace, estado: item.estado });
  }

  cerrarModal() {
    if (!this.procesando()) this.formItem.set(null);
  }

  guardar() {
    const f = this.formItem()!;
    if (!f.nombre.trim() || !f.enlace.trim()) {
      this.errorModal.set('El nombre y el enlace son obligatorios.');
      return;
    }

    const payload = {
      nombre: f.nombre.trim(),
      enlace: f.enlace.trim(),
      estado: f.estado
    };

    const msg = f.id ? '¿Seguro de modificar el proceso?' : '¿Seguro de guardar el proceso?';
    
    this.confirmar(msg, () => {
      return f.id ? this.service.update(f.id, payload) : this.service.create(payload);
    }, () => this.formItem.set(null));
  }

  eliminar(item: ProcesosResponse) {
    this.confirmar('¿Seguro de eliminar el proceso?', () => this.service.delete(item.codp));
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

  cancelarConfirmacion() {
    if (!this.procesando()) this.confirmacion.set(null);
  }
}