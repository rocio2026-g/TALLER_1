import { HttpErrorResponse } from '@angular/common/http';
export function apiError(error: HttpErrorResponse): string {
  if (error.status === 0 || error.status === 502 || error.status === 504) return 'No se pudo conectar con el backend. Comprueba que esté iniciado en el puerto 8081.';
  // 401 y 403 ya llegan con "mensaje" desde el backend (SIN_SESION, SESION_INVALIDA, SIN_PERMISO, etc.).
  return error.error?.mensaje || 'No se pudo completar la operación. Revisa los datos e inténtalo de nuevo.';
}
