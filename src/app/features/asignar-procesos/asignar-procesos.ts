import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AsignacionesService } from '../../core/services/asignaciones.service';
import { MenusService, MenusResponse } from '../../core/services/menus.service';
import { ProcesosService, ProcesosResponse } from '../../core/services/procesos.service';
import { apiError } from '../../core/services/api-error';

@Component({
  selector: 'app-asignar-procesos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asignar-procesos.html',
  styleUrl: './asignar-procesos.css'
})
export class AsignarProcesos implements OnInit {
  private asignacionesService = inject(AsignacionesService);
  private menusService = inject(MenusService);
  private procesosService = inject(ProcesosService);

  // Listas
  menus = signal<MenusResponse[]>([]);
  todosLosProcesos = signal<ProcesosResponse[]>([]);
  procesosAsignados = signal<number[]>([]);

  // Filtros de Menús
  filtroMenu = '';
  paginaMenu = 1;

  // Filtros de Procesos
  filtroProceso = '';
  filtroAsignacion = 'todos'; // 'todos' | 'asignados' | 'no-asignados'
  paginaProceso = 1;

  // Selección
  menuSeleccionado: number | null = null;

  // UI
  error = signal(''); 
  guardando = signal(false);
  mensajeExito = signal('');

  ngOnInit() {
    // Cargar combos
    this.menusService.getAll().subscribe(m => this.menus.set(m));
    this.procesosService.getAll().subscribe(p => this.todosLosProcesos.set(p));
  }

  // ==========================================
  // LÓGICA DE MENÚS (Izquierda)
  // ==========================================
  get menusFiltrados(): MenusResponse[] {
    let filtrados = this.menus();
    if (this.filtroMenu.trim()) {
      filtrados = filtrados.filter(m => m.nombre.toLowerCase().includes(this.filtroMenu.trim().toLowerCase()));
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

  seleccionarMenu(codm: number) {
    this.menuSeleccionado = codm;
    this.error.set('');
    this.mensajeExito.set('');
    this.cargarAsignaciones();
  }

  // ==========================================
  // LÓGICA DE PROCESOS (Derecha)
  // ==========================================
  get procesosFiltrados(): ProcesosResponse[] {
    let filtrados = this.todosLosProcesos();
    if (this.filtroProceso.trim()) {
      filtrados = filtrados.filter(p => p.nombre.toLowerCase().includes(this.filtroProceso.trim().toLowerCase()));
    }
    if (this.filtroAsignacion === 'asignados') {
      filtrados = filtrados.filter(p => this.procesosAsignados().includes(p.codp));
    } else if (this.filtroAsignacion === 'no-asignados') {
      filtrados = filtrados.filter(p => !this.procesosAsignados().includes(p.codp));
    }
    return filtrados;
  }

  get procesosPaginados(): ProcesosResponse[] {
    const TAMANO_PAGINA = 10;
    const inicio = (this.paginaProceso - 1) * TAMANO_PAGINA;
    return this.procesosFiltrados.slice(inicio, inicio + TAMANO_PAGINA);
  }

  get totalPaginasProceso(): number {
    return Math.ceil(this.procesosFiltrados.length / 10) || 1;
  }

  get paginasProceso(): number[] {
    const inicio = Math.max(1, Math.min(this.paginaProceso - 2, this.totalPaginasProceso - 4));
    return Array.from({ length: Math.min(5, this.totalPaginasProceso) }, (_, i) => inicio + i);
  }

  toggleProceso(codp: number, event: Event) {
    const isChecked = (event.target as HTMLInputElement).checked;
    const ids = new Set(this.procesosAsignados());
    if (isChecked) ids.add(codp); else ids.delete(codp);
    this.procesosAsignados.set(Array.from(ids));
  }

  // ==========================================
  // CARGAR Y GUARDAR
  // ==========================================
  cargarAsignaciones() {
    if (!this.menuSeleccionado) return;
    this.asignacionesService.getProcesosDeMenu(this.menuSeleccionado).subscribe({
      next: ids => this.procesosAsignados.set(ids),
      error: e => this.error.set(apiError(e))
    });
  }

  guardar() {
    if (!this.menuSeleccionado) return;
    this.guardando.set(true);
    this.error.set('');
    this.mensajeExito.set('');

    this.asignacionesService.asignarProcesosAMenu(this.menuSeleccionado, this.procesosAsignados()).subscribe({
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