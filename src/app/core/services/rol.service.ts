  import { Injectable, inject, signal } from '@angular/core';
  import { HttpClient } from '@angular/common/http';
  import { tap } from 'rxjs';
  export interface CajaMenu { codm: number; nombre: string; procesos: { codp: number; nombre: string; enlace: string }[]; }
  @Injectable({ providedIn: 'root' })
  export class RolService {
    private http = inject(HttpClient);
    rol = signal<number | null>(null);
    menus = signal<CajaMenu[]>([]);
    cargar(id: number) {
      this.rol.set(id); this.menus.set([]);
      return this.http.get<CajaMenu[]>(`/api/auth/menus/${id}`).pipe(tap(m => {
        this.menus.set(m.map(c => ({ ...c, procesos: c.procesos.filter(p => !p.enlace.startsWith('#')) })).filter(c => c.procesos.length > 0));
      }));
    }
    clear() { this.rol.set(null); this.menus.set([]); }
  }