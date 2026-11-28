import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AreasResponse {
  coda: number;
  nombre: string;
  estado: number;
  nivel:number;///nu=ivel de la practica
}

export interface AreasRequest {
  nombre: string;
  nivel:number;////de la practica
}

// Interfaz genérica para la paginación, igual a la que usas en personas
export interface Pagina<T> {
  contenido: T[];
  pagina: number;
  tamano: number;
  total: number;
  paginas: number;
}

@Injectable({
  providedIn: 'root'
})
export class AreasService {
  private apiUrl = '/api/areas';
  private http = inject(HttpClient);

  buscar(filtro: string, estado: string, pagina: number): Observable<Pagina<AreasResponse>> {
    return this.http.get<Pagina<AreasResponse>>(`${this.apiUrl}/buscar`, { params: { filtro, estado, pagina } });
  }

  getById(coda: number): Observable<AreasResponse> {
    return this.http.get<AreasResponse>(`${this.apiUrl}/${coda}`);
  }

  create(data: AreasRequest): Observable<AreasResponse> {
    return this.http.post<AreasResponse>(this.apiUrl, data);
  }

  update(coda: number, data: AreasRequest): Observable<AreasResponse> {
    return this.http.put<AreasResponse>(`${this.apiUrl}/${coda}`, data);
  }

  delete(coda: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${coda}`);
  }

  habilitar(coda: number): Observable<AreasResponse> {
    return this.http.put<AreasResponse>(`${this.apiUrl}/${coda}/habilitar`, {});
  }
}