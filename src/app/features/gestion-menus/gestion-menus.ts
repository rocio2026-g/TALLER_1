import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { MenusService, MenusResponse } from '../../core/services/menus.service';
import { apiError } from '../../core/services/api-error';
import { ExitoService } from '../../core/services/exito.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-gestion-menus',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmDialog],
  templateUrl: './gestion-menus.html',
  styleUrl: './gestion-menus.css'
})
export class GestionMenus implements OnInit {
  private service = inject(MenusService);
  private exito = inject(ExitoService);
  
  listaMenus = signal<MenusResponse[]>([]);
  cargando = signal(false);
  error = signal('');
  
  filtro = '';
  estado = 'activos';
  pagina = 1;
  totalPaginas = 1;

  formItem = signal<{ id: number | null; nombre: string } | null>(null);
  errorModal = signal('');
  confirmacion = signal<{ mensaje: string; accion: () => Observable<unknown>; alTerminar: () => void } | null>(null);
  procesando = signal(false);

  ngOnInit(): void { 
    this.cargar(); 
  }

  cargar(pagina = this.pagina) {
    this.cargando.set(true);
    this.service.getAll().subscribe({
      next: r => {
        let filtrados = r;
        if (this.filtro.trim()) {
          filtrados = filtrados.filter(menu => menu.nombre.toLowerCase().includes(this.filtro.trim().toLowerCase()));
        }
        if (this.estado === 'activos') {
          filtrados = filtrados.filter(menu => menu.estado === 1);
        } else if (this.estado === 'bajas') {
          filtrados = filtrados.filter(menu => menu.estado === 0);
        }

        const TAMANO_PAGINA = 10;
        this.totalPaginas = Math.ceil(filtrados.length / TAMANO_PAGINA) || 1;
        const inicio = (pagina - 1) * TAMANO_PAGINA;
        const paginados = filtrados.slice(inicio, inicio + TAMANO_PAGINA);

        this.pagina = pagina;
        this.listaMenus.set(paginados); 
        this.error.set(''); 
        this.cargando.set(false);
      },
      error: e => { this.error.set(apiError(e)); this.cargando.set(false); }
    });
  }

  filtrar() { this.cargar(1); }

  get paginas(): number[] {
    const inicio = Math.max(1, Math.min(this.pagina - 2, this.totalPaginas - 4));
    return Array.from({ length: Math.min(5, this.totalPaginas) }, (_, i) => inicio + i);
  }

  abrirNuevo() { this.errorModal.set(''); this.formItem.set({ id: null, nombre: '' }); }
  editar(item: MenusResponse) { this.errorModal.set(''); this.formItem.set({ id: item.codm, nombre: item.nombre }); }
  cerrarModal() { if (!this.procesando()) this.formItem.set(null); }

  guardar() {
    const f = this.formItem()!;
    if (!f.nombre.trim()) { this.errorModal.set('El nombre es obligatorio.'); return; }
    
    const payload = { nombre: f.nombre.trim(), estado: 1 };
    const msg = f.id ? '¿Seguro de modificar el menú?' : '¿Seguro de guardar el menú?';
    
    this.confirmar(msg, () => {
      return f.id ? this.service.update(f.id, payload) : this.service.create(payload);
    }, () => this.formItem.set(null));
  }

  eliminar(item: MenusResponse) {
    this.confirmar('¿Seguro de dar de baja el menú?', () => this.service.delete(item.codm));
  }

  habilitar(item: MenusResponse) {
    this.confirmar('¿Seguro de habilitar el menú?', () => this.service.update(item.codm, { nombre: item.nombre, estado: 1 }));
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