import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { params } from './util';

export interface EjemplaresResponse {
  codinv: number;
  disponible: number; // 1 = libre, 0 = ocupado
  estado: number;
  codt: number;
  titulo: string;
  perResp: string;
  perAnula: string;
}

export interface EjemplaresRequest {
  codt: number;
  cantidad: number;
}

export interface Pagina<T> { contenido: T[]; pagina: number; tamano: number; total: number; paginas: number; }

@Injectable({ providedIn: 'root' })
export class EjemplaresService {
  private apiUrl = '/api/ejemplares';
  private http = inject(HttpClient);


  buscar(filtro: string, estado: string, pagina: number, codt?: number | null): Observable<Pagina<EjemplaresResponse>> {
    return this.http.get<Pagina<EjemplaresResponse>>(`${this.apiUrl}/buscar`, { params: params({ filtro, estado, pagina, codt }) });
  }


  libres(): Observable<EjemplaresResponse[]> {
    return this.http.get<EjemplaresResponse[]>(`${this.apiUrl}/libres`);
  }

  create(data: EjemplaresRequest): Observable<EjemplaresResponse[]> {
    return this.http.post<EjemplaresResponse[]>(this.apiUrl, data);
  }


  cambiarCodigo(codinv: number, nuevo: number): Observable<EjemplaresResponse> {
    return this.http.put<EjemplaresResponse>(`${this.apiUrl}/${codinv}`, { codinv: nuevo });
  }

  delete(id: number): Observable<EjemplaresResponse> {
    return this.http.delete<EjemplaresResponse>(`${this.apiUrl}/${id}`);
  }

  habilitar(id: number): Observable<EjemplaresResponse> {
    return this.http.put<EjemplaresResponse>(`${this.apiUrl}/${id}/habilitar`, {});
  }
}
