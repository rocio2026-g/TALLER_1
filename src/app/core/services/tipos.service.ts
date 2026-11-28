import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface TiposResponse {
  codtipo: number;
  nombre: string;
  estado: number;
  sw: number;
}

export interface TiposRequest {
  nombre: string;
  sw: number;
}

export interface Pagina<T> {
  contenido: T[];
  pagina: number;
  tamano: number;
  total: number;
  paginas: number;
}

@Injectable({ providedIn: 'root' })
export class TiposService {
  private apiUrl = '/api/tipos';
  private http = inject(HttpClient);

  buscar(filtro: string, estado: string, pagina: number): Observable<Pagina<TiposResponse>> {
    return this.http.get<Pagina<TiposResponse>>(`${this.apiUrl}/buscar`, { params: { filtro, estado, pagina } });
  }

  create(data: TiposRequest): Observable<TiposResponse> {
    return this.http.post<TiposResponse>(this.apiUrl, data);
  }

  update(id: number, data: TiposRequest): Observable<TiposResponse> {
    return this.http.put<TiposResponse>(`${this.apiUrl}/${id}`, data);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  habilitar(id: number): Observable<TiposResponse> {
    return this.http.put<TiposResponse>(`${this.apiUrl}/${id}/habilitar`, {});
  }
}