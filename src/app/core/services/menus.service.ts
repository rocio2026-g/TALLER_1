import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface MenusResponse { codm: number; nombre: string; estado: number; }
export interface MenusRequest { codm?: number; nombre: string; estado: number; }

@Injectable({ providedIn: 'root' })
export class MenusService {
  private apiUrl = '/api/menus';
  private http = inject(HttpClient);

  getAll(): Observable<MenusResponse[]> { return this.http.get<MenusResponse[]>(this.apiUrl); }
  create(data: MenusRequest): Observable<MenusResponse> { return this.http.post<MenusResponse>(this.apiUrl, data); }
  update(id: number, data: MenusRequest): Observable<MenusResponse> { return this.http.put<MenusResponse>(`${this.apiUrl}/${id}`, data); }
  delete(id: number): Observable<void> { return this.http.delete<void>(`${this.apiUrl}/${id}`); }
}