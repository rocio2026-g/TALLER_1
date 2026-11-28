import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AsignacionesService } from '../../core/services/asignaciones.service';
import { PersonaService, PersonaResponse } from '../../core/services/persona.service';
import { RolesService, RolesResponse } from '../../core/services/roles.service';
import { apiError } from '../../core/services/api-error';

@Component({
  selector: 'app-asignar-roles',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asignar-roles.html',
  styleUrl: './asignar-roles.css'
})
export class AsignarRoles implements OnInit {
  private asignacionesService = inject(AsignacionesService);
  private personaService = inject(PersonaService);
  private rolesService = inject(RolesService);

  // Listas
  usuarios = signal<PersonaResponse[]>([]);
  todosLosRoles = signal<RolesResponse[]>([]);
  rolesAsignados = signal<number[]>([]);

  // Filtros de Usuarios
  filtroUsuario = '';
  paginaUsuario = 1;

  // Filtros de Roles
  filtroRol = '';
  filtroAsignacion = 'todos';
  paginaRol = 1;

  // Selección
  usuarioSeleccionado: PersonaResponse | null = null;

  // UI
  error = signal(''); 
  mensajeExito = signal('');

  ngOnInit() {
    // Cargar usuarios (solo los que tienen login)
    this.personaService.getAll().subscribe(p => {
      this.usuarios.set(p.filter(u => u.usuario != null));
    });
    this.rolesService.getAll().subscribe(r => this.todosLosRoles.set(r));
  }

  // ==========================================
  // LÓGICA DE USUARIOS (Izquierda)
  // ==========================================
  get usuariosFiltrados(): PersonaResponse[] {
    let filtrados = this.usuarios();
    if (this.filtroUsuario.trim()) {
      filtrados = filtrados.filter(u => 
        u.nombre.toLowerCase().includes(this.filtroUsuario.trim().toLowerCase()) ||
        (u.ap && u.ap.toLowerCase().includes(this.filtroUsuario.trim().toLowerCase()))
      );
    }
    return filtrados;
  }

  get usuariosPaginados(): PersonaResponse[] {
    const TAMANO_PAGINA = 10;
    const inicio = (this.paginaUsuario - 1) * TAMANO_PAGINA;
    return this.usuariosFiltrados.slice(inicio, inicio + TAMANO_PAGINA);
  }

  get totalPaginasUsuario(): number {
    return Math.ceil(this.usuariosFiltrados.length / 10) || 1;
  }

  get paginasUsuario(): number[] {
    const inicio = Math.max(1, Math.min(this.paginaUsuario - 2, this.totalPaginasUsuario - 4));
    return Array.from({ length: Math.min(5, this.totalPaginasUsuario) }, (_, i) => inicio + i);
  }

  seleccionarUsuario(u: PersonaResponse) {
    this.usuarioSeleccionado = u;
    this.error.set('');
    this.mensajeExito.set('');
    this.cargarAsignaciones();
  }

  // ==========================================
  // LÓGICA DE ROLES (Derecha)
  // ==========================================
  get rolesFiltrados(): RolesResponse[] {
    let filtrados = this.todosLosRoles();
    if (this.filtroRol.trim()) {
      filtrados = filtrados.filter(r => r.nombre.toLowerCase().includes(this.filtroRol.trim().toLowerCase()));
    }
    if (this.filtroAsignacion === 'asignados') {
      filtrados = filtrados.filter(r => this.rolesAsignados().includes(r.codr));
    } else if (this.filtroAsignacion === 'no-asignados') {
      filtrados = filtrados.filter(r => !this.rolesAsignados().includes(r.codr));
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

  toggleRol(codr: number, event: Event) {
    const isChecked = (event.target as HTMLInputElement).checked;
    const ids = new Set(this.rolesAsignados());
    if (isChecked) ids.add(codr); else ids.delete(codr);
    
    const nuevosRoles = Array.from(ids);
    this.rolesAsignados.set(nuevosRoles);
    this.guardarAsignacion(nuevosRoles);
  }

  // ==========================================
  // CARGAR Y GUARDAR
  // ==========================================
  cargarAsignaciones() {
    if (!this.usuarioSeleccionado || !this.usuarioSeleccionado.usuario) return;
    const rolesDelUsuario = this.usuarioSeleccionado.usuario.roles?.map(r => r.codr) || [];
    this.rolesAsignados.set(rolesDelUsuario);
  }


  guardarAsignacion(roles: number[]) {
    const persona = this.usuarioSeleccionado;
    if (!persona || !persona.usuario) return;
    const anteriores = persona.usuario.roles?.map(r => r.codr) ?? [];
    this.error.set('');
    this.personaService.modificarAcceso(persona.usuario.login, { rolIds: roles }).subscribe({
      next: u => {
        // Mantener la lista local al día para que al volver a elegir este usuario se vean sus roles reales.
        if (persona.usuario) persona.usuario.roles = u.roles ?? this.todosLosRoles().filter(r => roles.includes(r.codr));
        this.rolesAsignados.set(persona.usuario?.roles?.map(r => r.codr) ?? roles);
        this.mensajeExito.set('Se realizó correctamente.');
        setTimeout(() => this.mensajeExito.set(''), 3000);
      },
      error: e => {
        this.rolesAsignados.set(anteriores);   // revertir los checks si el backend rechazó el cambio
        this.error.set(apiError(e));
      }
    });
  }
}