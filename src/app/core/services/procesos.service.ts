import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ProcesosResponse { codp: number; nombre: string; enlace: string; estado: number; }
export interface ProcesosRequest { codp?: number; nombre: string; enlace: string; estado: number; }

@Injectable({ providedIn: 'root' })
export class ProcesosService {
  private apiUrl = '/api/procesos';
  private http = inject(HttpClient);

  getAll(): Observable<ProcesosResponse[]> { return this.http.get<ProcesosResponse[]>(this.apiUrl); }
  create(data: ProcesosRequest): Observable<ProcesosResponse> { return this.http.post<ProcesosResponse>(this.apiUrl, data); }
  update(id: number, data: ProcesosRequest): Observable<ProcesosResponse> { return this.http.put<ProcesosResponse>(`${this.apiUrl}/${id}`, data); }
  delete(id: number): Observable<void> { return this.http.delete<void>(`${this.apiUrl}/${id}`); }
}