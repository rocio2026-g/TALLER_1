import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Authservice } from './authservice';
import { catchError, map, of } from 'rxjs';
export const adminGuard: CanActivateFn = () => {
  const auth = inject(Authservice), router = inject(Router);
  const allowed = () => auth.session()?.roles.some(r => r.estado === 1 && r.nombre.toLowerCase() === 'administrador') ? true : router.createUrlTree(['/app']);
  if (auth.session()) return allowed();
  if (!auth.token) return router.createUrlTree(['/app']);
  return auth.restore().pipe(map(() => allowed()), catchError(() => of(router.createUrlTree(['/app']))));
};
