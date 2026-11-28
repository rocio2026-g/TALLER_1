import { Component, OnInit, DestroyRef, inject, effect, ChangeDetectorRef } from '@angular/core';
import { Router, RouterOutlet, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { filter, interval, startWith, switchMap, catchError, EMPTY } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { Usuario } from '../../shared/components/usuario/usuario';
import { RolService } from '../../core/services/rol.service';
import { Authservice } from '../../core/auth/authservice';
import { apiError } from '../../core/services/api-error';
import { ExitoService } from '../../core/services/exito.service';
@Component({ selector: 'app-main-layout', imports: [RouterOutlet, CommonModule, FormsModule, SidebarComponent, Usuario], templateUrl: './main-layout.html', styleUrl: './main-layout.css' })
export class MainLayout implements OnInit {
  auth = inject(Authservice); rolService = inject(RolService); exito = inject(ExitoService);
  private router = inject(Router); private http = inject(HttpClient); private destroy = inject(DestroyRef);
  private cdr = inject(ChangeDetectorRef);
  fechaLiteral = '';saludo =''; fechaError = ''; error = ''; sidebarAbierto = false; rolSeleccionado: number | null = null;
  constructor() { effect(() => { if (!this.auth.session()) { this.rolService.clear(); this.rolSeleccionado = null; } }); }
  ngOnInit() {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed(this.destroy)).subscribe(() => this.cerrarSidebar());
    interval(60000).pipe(startWith(0), switchMap(() => this.http.get<{ fechaHora: string, saludo:string }>('/api/sistema/hora').pipe(catchError(() => { this.fechaError = 'Fecha del servidor no disponible'; this.cdr.markForCheck(); return EMPTY; }))), takeUntilDestroyed(this.destroy)).subscribe(r => {
      this.fechaLiteral = new Date(r.fechaHora).toLocaleDateString('es-BO', { timeZone: 'America/La_Paz', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); this.saludo=r.saludo?? '';this.fechaError = ''; this.cdr.markForCheck();///mostraraquimodifique no olvidar
                                                                                                                
    });
    if (this.auth.token) this.auth.restore().subscribe({ next: () => this.elegirPrimerRol(false), error: () => this.auth.clear() });
  }
  elegirPrimerRol(navigate = true) { this.rolSeleccionado = this.auth.session()?.roles[0]?.codr ?? null; this.onCambioRol(navigate); }
  onCambioRol(navigate = true) {
    this.error = ''; this.rolService.clear();
    if (this.rolSeleccionado) this.rolService.cargar(this.rolSeleccionado).subscribe({ error: e => { this.error = apiError(e); this.cdr.markForCheck(); } });
    if (navigate) this.router.navigateByUrl('/app');
  }
  toggleSidebar() { this.sidebarAbierto = !this.sidebarAbierto; }
  cerrarSidebar() { this.sidebarAbierto = false; }
  onDesconexion() { this.cerrarSidebar(); this.router.navigateByUrl('/app'); }
}





/*
/////////<!-- ANTES -->
<span class="fecha-literal">{{ fechaError || fechaLiteral || 'Consultando fecha del servidor...' }}</span>

<!-- DESPUÉS -->
<span class="fecha-literal">{{ fechaError || fechaLiteral || 'Consultando fecha del servidor...' }}<ng-container *ngIf="saludo && fechaLiteral && !fechaError"> - {{ saludo }}</ng-container></span>
*/