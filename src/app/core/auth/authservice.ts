import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { PersonaResponse } from '../services/persona.service';
import { RolesResponse } from '../services/roles.service';
export interface SessionResponse {
  persona: PersonaResponse; token?: string; fecha: string; fechaHora: string;
  username: string; user: string; cedula: number | null; telefono?: string | null; roles: RolesResponse[];
}
@Injectable({ providedIn: 'root' })
export class Authservice {
  private http = inject(HttpClient);
  session = signal<SessionResponse | null>(null);
  token = sessionStorage.getItem('biblioteca_token') ?? '';
  login(credentials: { login: string; passwd: string }) {
    return this.http.post<SessionResponse>('/api/auth/login', credentials).pipe(tap(s => {
      this.token = s.token ?? ''; sessionStorage.setItem('biblioteca_token', this.token); this.session.set(s);
    }));
  }
  restore() { return this.http.get<SessionResponse>('/api/auth/me').pipe(tap(s => this.session.set(s))); }
  logout() { return this.http.post<void>('/api/auth/logout', {}).pipe(tap(() => this.clear())); }
  clear() { this.token = ''; sessionStorage.removeItem('biblioteca_token'); this.session.set(null); }
  uploadPhoto(foto: File) {
    const data = new FormData(); data.append('foto', foto);
    return this.http.post<{ foto: string }>('/api/auth/foto', data).pipe(tap(r => {
      this.session.update(s => s ? { ...s, persona: { ...s.persona, foto: r.foto } } : s);
    }));
  }
}