import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { Authservice } from './authservice';
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Authservice);
  const api = req.url.startsWith('/api/');
  if (api && auth.token && req.url !== '/api/auth/login') req = req.clone({ setHeaders: { Authorization: `Bearer ${auth.token}` } });
  return next(req).pipe(catchError(error => {
    if (api && error.status === 401 && req.url !== '/api/auth/login') auth.clear();
    return throwError(() => error);
  }));
};
