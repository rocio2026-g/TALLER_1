import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface RolesResponse {
  codr: number;
  nombre: string;
  estado: number; // 1 = Activo, 0 = Anulado
}

export interface RolesRequest {
  codr?: number;
  nombre: string;
  estado: number;
}

@Injectable({
  providedIn: 'root'
})
export class RolesService {
  private backend = '/api/roles';
  private http = inject(HttpClient);

  getAll(): Observable<RolesResponse[]> {
    return this.http.get<RolesResponse[]>(this.backend);
  }

  getById(codr: number): Observable<RolesResponse> {
    return this.http.get<RolesResponse>(`${this.backend}/${codr}`);
  }

  create(rol: RolesRequest): Observable<RolesResponse> {
    return this.http.post<RolesResponse>(this.backend, rol);
  }

  update(codr: number, rol: RolesRequest): Observable<RolesResponse> {
    return this.http.put<RolesResponse>(`${this.backend}/${codr}`, rol);
  }

  delete(codr: number): Observable<void> {
    return this.http.delete<void>(`${this.backend}/${codr}`);
  }
}