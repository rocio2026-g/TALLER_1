import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface EditorialesResponse {
  code: number;
  nombre: string;
  estado: number;
}

export interface EditorialesRequest {
  nombre: string;
}

export interface Pagina<T> {
  contenido: T[]; pagina: number; tamano: number; total: number; paginas: number;
}

@Injectable({ providedIn: 'root' })
export class EditorialesService {
  private apiUrl = '/api/editoriales';
  private http = inject(HttpClient);

  buscar(filtro: string, estado: string, pagina: number): Observable<Pagina<EditorialesResponse>> {
    return this.http.get<Pagina<EditorialesResponse>>(`${this.apiUrl}/buscar`, { params: { filtro, estado, pagina } });
  }
  getById(code: number): Observable<EditorialesResponse> {
    return this.http.get<EditorialesResponse>(`${this.apiUrl}/${code}`);
  }
  create(data: EditorialesRequest): Observable<EditorialesResponse> {
    return this.http.post<EditorialesResponse>(this.apiUrl, data);
  }
  update(code: number, data: EditorialesRequest): Observable<EditorialesResponse> {
    return this.http.put<EditorialesResponse>(`${this.apiUrl}/${code}`, data);
  }
  delete(code: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${code}`);
  }
  habilitar(code: number): Observable<EditorialesResponse> {
    return this.http.put<EditorialesResponse>(`${this.apiUrl}/${code}/habilitar`, {});
  }
}