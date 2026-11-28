import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AutoresResponse { coda: number; nombre: string; ap: string; am: string; genero: string; estado: number; }
export interface AutoresRequest { nombre: string; ap: string; am: string; genero: string; }
export interface Pagina<T> { contenido: T[]; pagina: number; tamano: number; total: number; paginas: number; }

@Injectable({ providedIn: 'root' })
export class AutoresService {
  private apiUrl = '/api/autores';
  private http = inject(HttpClient);

  buscar(filtro: string, estado: string, pagina: number): Observable<Pagina<AutoresResponse>> {
    return this.http.get<Pagina<AutoresResponse>>(`${this.apiUrl}/buscar`, { params: { filtro, estado, pagina } });
  }
  create(data: AutoresRequest): Observable<AutoresResponse> { return this.http.post<AutoresResponse>(this.apiUrl, data); }
  update(id: number, data: AutoresRequest): Observable<AutoresResponse> { return this.http.put<AutoresResponse>(`${this.apiUrl}/${id}`, data); }
  delete(id: number): Observable<void> { return this.http.delete<void>(`${this.apiUrl}/${id}`); }
  habilitar(id: number): Observable<AutoresResponse> { return this.http.put<AutoresResponse>(`${this.apiUrl}/${id}/habilitar`, {}); }
}