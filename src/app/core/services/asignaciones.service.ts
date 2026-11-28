import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AsignacionesService {
  private apiUrl = '/api';
  private http = inject(HttpClient);

  // Para Menús -> Procesos
  getProcesosDeMenu(codm: number): Observable<number[]> {
    return this.http.get<number[]>(`${this.apiUrl}/menus/${codm}/procesos`);
  }
  asignarProcesosAMenu(codm: number, ids: number[]): Observable<number[]> {
    return this.http.put<number[]>(`${this.apiUrl}/menus/${codm}/procesos`, { ids });
  }

  // Para Roles -> Menús
  getMenusDeRol(codr: number): Observable<number[]> {
    return this.http.get<number[]>(`${this.apiUrl}/roles/${codr}/menus`);
  }
  asignarMenusARol(codr: number, ids: number[]): Observable<number[]> {
    return this.http.put<number[]>(`${this.apiUrl}/roles/${codr}/menus`, { ids });
  }
}