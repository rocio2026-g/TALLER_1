import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { params } from './util';

export interface DevolucionResponse {
  codd: number; // <-- Antes era codip
  fecha: string;
  estado: number;
  login: string;
  codp: number; // <-- Antes era codprestamo
  ci: number;
  persona: string;
  ejemplares: { codinv: number; codt: number; titulo: string }[];
}

export interface DevolucionRequest {
  codp: number; // <-- ID del préstamo
  codinvs: number[]; // <-- Lista de ejemplares a devolver
}

export interface Pagina<T> { contenido: T[]; pagina: number; tamano: number; total: number; paginas: number; }

@Injectable({ providedIn: 'root' })
export class DevolucionesService {
  private apiUrl = '/api/devoluciones';
  private http = inject(HttpClient);


  buscar(f: { filtro?: string; estado?: string; desde?: string; hasta?: string }, pagina: number): Observable<Pagina<DevolucionResponse>> {
    return this.http.get<Pagina<DevolucionResponse>>(`${this.apiUrl}/buscar`, {
      params: params({ filtro: f.filtro, estado: f.estado ?? 'activos', desde: f.desde, hasta: f.hasta, pagina })
    });
  }

  create(data: DevolucionRequest): Observable<DevolucionResponse> {
    return this.http.post<DevolucionResponse>(this.apiUrl, data);
  }

  anular(id: number): Observable<DevolucionResponse> {
    return this.http.delete<DevolucionResponse>(`${this.apiUrl}/${id}`);
  }
}