import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AsignacionesService } from '../../core/services/asignaciones.service';
import { RolesService, RolesResponse } from '../../core/services/roles.service';
import { MenusService, MenusResponse } from '../../core/services/menus.service';
import { apiError } from '../../core/services/api-error';

@Component({
  selector: 'app-asignar-menus',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asignar-menus.html',
  styleUrl: './asignar-menus.css'
})
export class AsignarMenus implements OnInit {
  private asignacionesService = inject(AsignacionesService);
  private rolesService = inject(RolesService);
  private menusService = inject(MenusService);

  // Listas
  roles = signal<RolesResponse[]>([]);
  todosLosMenus = signal<MenusResponse[]>([]);
  menusAsignados = signal<number[]>([]);

  // Filtros de Roles
  filtroRol = '';
  paginaRol = 1;

  // Filtros de Menús
  filtroMenu = '';
  filtroAsignacion = 'todos'; // 'todos' | 'asignados' | 'no-asignados'
  paginaMenu = 1;

  // Selección
  rolSeleccionado: number | null = null;

  // UI
  error = signal(''); 
  guardando = signal(false);
  mensajeExito = signal('');

  ngOnInit() {
    // Cargar combos
    this.rolesService.getAll().subscribe(r => this.roles.set(r));
    this.menusService.getAll().subscribe(m => this.todosLosMenus.set(m));
  }

  // ==========================================
  // LÓGICA DE ROLES (Izquierda)
  // ==========================================
  get rolesFiltrados(): RolesResponse[] {
    let filtrados = this.roles();
    if (this.filtroRol.trim()) {
      filtrados = filtrados.filter(r => r.nombre.toLowerCase().includes(this.filtroRol.trim().toLowerCase()));
    }
    return filtrados;
  }

  get rolesPaginados(): RolesResponse[] {
    const TAMANO_PAGINA = 10;
    const inicio = (this.paginaRol - 1) * TAMANO_PAGINA;
    return this.rolesFiltrados.slice(inicio, inicio + TAMANO_PAGINA);
  }

  get totalPaginasRol(): number {
    return Math.ceil(this.rolesFiltrados.length / 10) || 1;
  }

  get paginasRol(): number[] {
    const inicio = Math.max(1, Math.min(this.paginaRol - 2, this.totalPaginasRol - 4));
    return Array.from({ length: Math.min(5, this.totalPaginasRol) }, (_, i) => inicio + i);
  }

  seleccionarRol(codr: number) {
    this.rolSeleccionado = codr;
    this.error.set('');
    this.mensajeExito.set('');
    this.cargarAsignaciones();
  }

  // ==========================================
  // LÓGICA DE MENÚS (Derecha)
  // ==========================================
  get menusFiltrados(): MenusResponse[] {
    let filtrados = this.todosLosMenus();
    if (this.filtroMenu.trim()) {
      filtrados = filtrados.filter(m => m.nombre.toLowerCase().includes(this.filtroMenu.trim().toLowerCase()));
    }
    if (this.filtroAsignacion === 'asignados') {
      filtrados = filtrados.filter(m => this.menusAsignados().includes(m.codm));
    } else if (this.filtroAsignacion === 'no-asignados') {
      filtrados = filtrados.filter(m => !this.menusAsignados().includes(m.codm));
    }
    return filtrados;
  }

  get menusPaginados(): MenusResponse[] {
    const TAMANO_PAGINA = 10;
    const inicio = (this.paginaMenu - 1) * TAMANO_PAGINA;
    return this.menusFiltrados.slice(inicio, inicio + TAMANO_PAGINA);
  }

  get totalPaginasMenu(): number {
    return Math.ceil(this.menusFiltrados.length / 10) || 1;
  }

  get paginasMenu(): number[] {
    const inicio = Math.max(1, Math.min(this.paginaMenu - 2, this.totalPaginasMenu - 4));
    return Array.from({ length: Math.min(5, this.totalPaginasMenu) }, (_, i) => inicio + i);
  }

  toggleMenu(codm: number, event: Event) {
    const isChecked = (event.target as HTMLInputElement).checked;
    const ids = new Set(this.menusAsignados());
    if (isChecked) ids.add(codm); else ids.delete(codm);
    this.menusAsignados.set(Array.from(ids));
  }

  // ==========================================
  // CARGAR Y GUARDAR
  // ==========================================
  cargarAsignaciones() {
    if (!this.rolSeleccionado) return;
    this.asignacionesService.getMenusDeRol(this.rolSeleccionado).subscribe({
      next: ids => this.menusAsignados.set(ids),
      error: e => this.error.set(apiError(e))
    });
  }

  guardar() {
    if (!this.rolSeleccionado) return;
    this.guardando.set(true);
    this.error.set('');
    this.mensajeExito.set('');

    this.asignacionesService.asignarMenusARol(this.rolSeleccionado, this.menusAsignados()).subscribe({
      next: () => { 
        this.guardando.set(false); 
        this.mensajeExito.set('Se realizó correctamente.'); 
      },
      error: e => { 
        this.guardando.set(false); 
        this.error.set(apiError(e)); 
      }
    });
  }
}