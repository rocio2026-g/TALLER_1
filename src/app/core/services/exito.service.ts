import { Injectable, signal } from '@angular/core';

/**
 * Mensaje de éxito compartido para todas las gestiones.
 * Se muestra en el layout principal y se oculta solo.
 */
@Injectable({ providedIn: 'root' })
export class ExitoService {
  readonly mensaje = signal('');
  private temporizador: ReturnType<typeof setTimeout> | null = null;

  mostrar(texto = 'Se realizó correctamente.'): void {
    if (this.temporizador) clearTimeout(this.temporizador);
    this.mensaje.set(texto);
    this.temporizador = setTimeout(() => this.limpiar(), 3500);
  }

  limpiar(): void {
    if (this.temporizador) {
      clearTimeout(this.temporizador);
      this.temporizador = null;
    }
    this.mensaje.set('');
  }
}
