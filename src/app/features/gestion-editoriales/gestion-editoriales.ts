import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { EditorialesService, EditorialesResponse, Pagina } from '../../core/services/editoriales.service';
import { apiError } from '../../core/services/api-error';
import { ExitoService } from '../../core/services/exito.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-gestion-editoriales',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmDialog],
  templateUrl: './gestion-editoriales.html',
  styleUrl: './gestion-editoriales.css'
})
export class GestionEditoriales implements OnInit {
  private service = inject(EditorialesService);
  private exito = inject(ExitoService);

  resultado = signal<Pagina<EditorialesResponse> | null>(null);
  cargando = signal(false);
  error = signal('');
  filtro = ''; estado = 'activos'; pagina = 1;

  formItem = signal<{ id: number | null; nombre: string } | null>(null);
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

  abrirNuevo() { this.errorModal.set(''); this.formItem.set({ id: null, nombre: '' }); }
  editar(item: EditorialesResponse) { this.errorModal.set(''); this.formItem.set({ id: item.code, nombre: item.nombre }); }
  cerrarModal() { if (!this.procesando()) this.formItem.set(null); }

  guardar() {
    const f = this.formItem()!;
    if (!f.nombre.trim()) { this.errorModal.set('El nombre es obligatorio.'); return; }
    const msg = f.id ? '¿Seguro de modificar la editorial?' : '¿Seguro de guardar la editorial?';
    this.confirmar(msg, () => {
      return f.id ? this.service.update(f.id, { nombre: f.nombre.trim() }) : this.service.create({ nombre: f.nombre.trim() });
    }, () => this.formItem.set(null));
  }

  eliminar(item: EditorialesResponse) { this.confirmar('¿Seguro de eliminar la editorial?', () => this.service.delete(item.code)); }
  habilitar(item: EditorialesResponse) { this.confirmar('¿Seguro de habilitar la editorial?', () => this.service.habilitar(item.code)); }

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