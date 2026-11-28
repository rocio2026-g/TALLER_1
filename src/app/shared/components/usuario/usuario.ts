import { Component, Output, EventEmitter, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Authservice } from '../../../core/auth/authservice';
import { apiError } from '../../../core/services/api-error';
import { ExitoService } from '../../../core/services/exito.service';

@Component({ selector: 'app-usuario', imports: [CommonModule, FormsModule], templateUrl: './usuario.html', styleUrl: './usuario.css' })
export class Usuario {
  private cdr = inject(ChangeDetectorRef);
  auth = inject(Authservice);
  private exito = inject(ExitoService);

  @Output() loginExitoso = new EventEmitter<void>(); @Output() desconexion = new EventEmitter<void>();
  mostrarPopupUsuario = false; mostrarModalLogin = false; mostrarModalFoto = false; cargando = false; error = '';
  nuevaFoto: File | null = null; fotoFallida = '';
  credenciales = { login: '', passwd: '' };
  abrirLogin() { this.mostrarPopupUsuario = false; this.mostrarModalLogin = true; this.error = ''; }
  cancelarLogin() { if(this.cargando) return; this.mostrarModalLogin = false; this.credenciales = { login:'',passwd:'' }; this.error = ''; }
  desconectar() {
    this.cargando = true; this.error = '';
    this.auth.logout().subscribe({ next: () => { this.cargando = false; this.cdr.markForCheck(); this.mostrarPopupUsuario = false; this.desconexion.emit(); }, error: e => { this.cargando = false; this.cdr.markForCheck(); this.error = apiError(e); if(!this.auth.token) { this.mostrarPopupUsuario = false; this.desconexion.emit(); } } });
  }
  aceptarLogin() {
    if(this.cargando) return;
    if (!this.credenciales.login.trim() || !this.credenciales.passwd) { this.error = 'Ingresa usuario y contraseña.'; return; }
    this.cargando = true; this.error = '';
    this.auth.login({ ...this.credenciales, login: this.credenciales.login.trim() }).subscribe({
      next: () => { this.cargando = false; this.cdr.markForCheck(); this.cancelarLogin(); this.loginExitoso.emit(); },
      error: e => { this.cargando = false; this.cdr.markForCheck(); this.error = apiError(e); }
    });
  }
  fotoVisible() { const foto = this.auth.session()?.persona?.foto; return !!foto && foto !== this.fotoFallida; }
  abrirFoto() { this.mostrarPopupUsuario = false; this.mostrarModalFoto = true; this.nuevaFoto = null; this.error = ''; }
  cancelarFoto() { if(this.cargando) return; this.mostrarModalFoto = false; this.nuevaFoto = null; this.error = ''; }
  elegirFoto(event: Event) { this.nuevaFoto = (event.target as HTMLInputElement).files?.[0] ?? null; this.error = ''; }
  modificarFoto() {
    if(this.cargando) return;
    const file = this.nuevaFoto;
    if (!file) { this.error = 'Selecciona la nueva foto.'; return; }
    if(file.size > 2*1024*1024 || !['image/png','image/jpeg'].includes(file.type)) { this.error = 'Selecciona una foto PNG o JPEG de hasta 2 MB.'; return; }
    this.cargando = true; this.error = '';
    this.auth.uploadPhoto(file).subscribe({ next: () => { this.cargando = false; this.cancelarFoto(); this.exito.mostrar(); this.cdr.markForCheck(); }, error: e => { this.cargando = false; this.cdr.markForCheck(); this.error = apiError(e); } });
  }
}
