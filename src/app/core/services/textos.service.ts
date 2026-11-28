import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { params } from './util';

export interface TextosResponse {
  codt: number;
  titulo: string;
  resumen: string;
  isbn: string;
  edicion: number;
  fechapub: string;
  coda: number;
  area: string;
  code: number;
  editorial: string;
  estado: number;
  autores: { coda: number; nombre: string }[];
  tipos: { codtipo: number; nombre: string; sw: number; docum: string | null }[];
}

export interface TextosRequest {
  titulo: string;
  resumen: string;
  isbn: string;
  edicion: number;
  fechapub: string;
  coda: number;
  code: number;
  autorIds: number[];
  tipoIds: number[];
}


export interface FiltrosTexto {
  filtro?: string;
  estado?: string;
  code?: number | null;
  coda?: number | null;
  codtipo?: number | null;
  autor?: number | null;
}

export interface Pagina<T> { contenido: T[]; pagina: number; tamano: number; total: number; paginas: number; }

@Injectable({ providedIn: 'root' })
export class TextosService {
  private apiUrl = '/api/textos';
  private http = inject(HttpClient);

  buscar(f: FiltrosTexto, pagina: number): Observable<Pagina<TextosResponse>> {
    return this.http.get<Pagina<TextosResponse>>(`${this.apiUrl}/buscar`, {
      params: params({ filtro: f.filtro, estado: f.estado ?? 'activos', code: f.code, coda: f.coda, codtipo: f.codtipo, autor: f.autor, pagina })
    });
  }

  getById(id: number): Observable<TextosResponse> {
    return this.http.get<TextosResponse>(`${this.apiUrl}/${id}`);
  }

  create(data: TextosRequest): Observable<TextosResponse> {
    return this.http.post<TextosResponse>(this.apiUrl, data);
  }

  update(id: number, data: TextosRequest): Observable<TextosResponse> {
    return this.http.put<TextosResponse>(`${this.apiUrl}/${id}`, data);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  habilitar(id: number): Observable<TextosResponse> {
    return this.http.put<TextosResponse>(`${this.apiUrl}/${id}/habilitar`, {});
  }

  subirDocumento(id: number, codtipo: number, archivo: File): Observable<TextosResponse> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    return this.http.post<TextosResponse>(`${this.apiUrl}/${id}/documento/${codtipo}`, formData);
  }

  urlDocumento(codt: number, codtipo: number): string {
    return `${this.apiUrl}/${codt}/documento/${codtipo}`;
  }
}
