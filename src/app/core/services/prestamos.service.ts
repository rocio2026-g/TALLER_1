import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { params } from './util';

export interface PrestamoResponse {
  codp: number;
  fecha: string;
  fini: string;
  ffin: string;
  tipopres: number;
  estado: number;
  ci: number;
  persona: string;
  login: string;
  ejemplares: { codinv: number; codt: number; titulo: string; devuelto: boolean }[];
}

export interface PrestamoRequest {
  ci: number;
  tipopres: number;
  fini: string;
  ffin: string;
  codinvs: number[];
}

export interface PersonaCiResponse {
  codper: number;
  ci: number;
  nombre: string;
  tipoper: string;
  estado: number;
}


export interface FiltrosPrestamo {
  filtro?: string;
  estado?: string;
  desde?: string;
  hasta?: string;
  situacion?: 'prestados' | 'devueltos' | '';
  codinv?: number | null;
}

export interface Pagina<T> { contenido: T[]; pagina: number; tamano: number; total: number; paginas: number; }

@Injectable({ providedIn: 'root' })
export class PrestamosService {
  private apiUrl = '/api/prestamos';
  private http = inject(HttpClient);

  buscar(f: FiltrosPrestamo, pagina: number): Observable<Pagina<PrestamoResponse>> {
    return this.http.get<Pagina<PrestamoResponse>>(`${this.apiUrl}/buscar`, {
      params: params({ filtro: f.filtro, estado: f.estado ?? 'activos', desde: f.desde, hasta: f.hasta, situacion: f.situacion, codinv: f.codinv, pagina })
    });
  }

  /** Todas las personas activas con CI (para el combo del préstamo). */
  personas(): Observable<PersonaCiResponse[]> {
    return this.http.get<PersonaCiResponse[]>(`${this.apiUrl}/personas`);
  }

  personaPorCi(ci: number): Observable<PersonaCiResponse> {
    return this.http.get<PersonaCiResponse>(`${this.apiUrl}/persona/${ci}`);
  }

  create(data: PrestamoRequest): Observable<PrestamoResponse> {
    return this.http.post<PrestamoResponse>(this.apiUrl, data);
  }

  anular(id: number): Observable<PrestamoResponse> {
    return this.http.delete<PrestamoResponse>(`${this.apiUrl}/${id}`);
  }
}
