import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface RolesResponse { codr: number; nombre: string; estado: number; }
export interface RolesRequest { nombre: string; estado: number; }

@Injectable({ providedIn: 'root' })
export class RolesCrudService {
  private apiUrl = '/api/roles';
  private http = inject(HttpClient);

  getAll(): Observable<RolesResponse[]> {
    return this.http.get<RolesResponse[]>(this.apiUrl);
  }
  create(data: RolesRequest): Observable<RolesResponse> {
    return this.http.post<RolesResponse>(this.apiUrl, data);
  }
  update(id: number, data: RolesRequest): Observable<RolesResponse> {
    return this.http.put<RolesResponse>(`${this.apiUrl}/${id}`, data);
  }
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}