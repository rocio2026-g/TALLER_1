import { Routes } from '@angular/router';
import { adminGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  ////////RUTA PÚBLICA (Invitados) - Búsqueda Digital
  { path: 'buscar', loadComponent: () => import('./features/busqueda-digital/busqueda-digital').then(m => m.BusquedaDigital) },
  
  //RUTA PROTEGIDA (Sistema completo con Layout)
  { 
    path: 'app', 
    loadComponent: () => import('./layout/main-layout/main-layout').then(m => m.MainLayout), 
    children: [
      // INICIO
      { path: '', loadComponent: () => import('./features/menu-inicio/menu-inicio.component').then(m => m.MenuInicioComponent) },
      { path: 'inicio', redirectTo: '', pathMatch: 'full' },
      
      // SISTEMA (Solo Admin)
      { path: 'sistema/personal', canActivate: [adminGuard], loadComponent: () => import('./features/sistema_personal/personal-list').then(m => m.PersonalList) },
      { path: 'sistema/roles', canActivate: [adminGuard], loadComponent: () => import('./features/gestion-roles/gestion-roles').then(m => m.GestionRoles) },
      { path: 'sistema/menus', canActivate: [adminGuard], loadComponent: () => import('./features/gestion-menus/gestion-menus').then(m => m.GestionMenus) },
      { path: 'sistema/procesos', canActivate: [adminGuard], loadComponent: () => import('./features/gestion-procesos/gestion-procesos').then(m => m.GestionProcesos) },
      { path: 'sistema/asignar-menus', canActivate: [adminGuard], loadComponent: () => import('./features/asignar-menus/asignar-menus').then(m => m.AsignarMenus) },
      { path: 'sistema/asignar-procesos', canActivate: [adminGuard], loadComponent: () => import('./features/asignar-procesos/asignar-procesos').then(m => m.AsignarProcesos) },
      { path: 'sistema/asignar-roles', canActivate: [adminGuard], loadComponent: () => import('./features/asignar-roles/asignar-roles').then(m => m.AsignarRoles) },
      
      // BIBLIOTECA (Catálogo)
      { path: 'biblioteca/areas', loadComponent: () => import('./features/gestion-areas/gestion-areas').then(m => m.GestionAreas) },
      { path: 'biblioteca/editoriales', loadComponent: () => import('./features/gestion-editoriales/gestion-editoriales').then(m => m.GestionEditoriales) },
      { path: 'biblioteca/tipos', loadComponent: () => import('./features/gestion-tipos/gestion-tipos').then(m => m.GestionTipos) },
      { path: 'biblioteca/autores', loadComponent: () => import('./features/gestion-autores/gestion-autores').then(m => m.GestionAutores) },
      
      // BIBLIOTECA (Operaciones)
      { path: 'biblioteca/textos', loadComponent: () => import('./features/gestion-textos/gestion-textos').then(m => m.GestionTextos) },
      { path: 'biblioteca/ejemplares', loadComponent: () => import('./features/gestion-ejemplares/gestion-ejemplares').then(m => m.GestionEjemplares) },
      
      // BIBLIOTECA (Préstamos y Devoluciones)
      { path: 'biblioteca/prestamos', canActivate: [adminGuard], loadComponent: () => import('./features/gestion-prestamos/gestion-prestamos').then(m => m.GestionPrestamos) },
      { path: 'biblioteca/devoluciones', canActivate: [adminGuard], loadComponent: () => import('./features/gestion-devoluciones/gestion-devoluciones').then(m => m.GestionDevoluciones) },
      { path: 'biblioteca/anular-devoluciones', canActivate: [adminGuard], loadComponent: () => import('./features/anular-devoluciones/anular-devoluciones').then(m => m.AnularDevoluciones) },
      
      // RUTA COMODÍN (Dentro del Layout)
      { path: '**', loadComponent: () => import('./features/pendiente/pendiente').then(m => m.Pendiente) }
    ] 
  },
  
  // Redirecciones globales
  { path: '', redirectTo: 'buscar', pathMatch: 'full' }, 
  { path: '**', redirectTo: 'buscar' }
];