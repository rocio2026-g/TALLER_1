import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface UsuarioDTO {
  login: string;
  passwd?: string;
  roles?: { codr: number; nombre: string; estado: number }[];
}

export interface PersonaRequest {
  nombre: string;
  ci?: number | null;
  estado?: number;
  rolIds?: number[];
  telefonos?: string[];
  ap: string;
  am: string;
  genero: string;
  tipoper: string;
  foto?: string;
  usuario?: UsuarioDTO | null;
}

export interface PersonaResponse {
  codper: number;
  nombre: string;
  ap: string;
  am: string;
  genero: string;
  tipoper: string;
  estado: number;
  ci?: number | null;
  foto?: string;
  telefonos?: string[];
  usuario?: UsuarioDTO;
}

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
export class PersonaService {
  private apiUrl = '/api/persona'; // Ajusta a la URL de tu API

  constructor(private http: HttpClient) {}

  getAll(): Observable<PersonaResponse[]> {
    return this.http.get<PersonaResponse[]>(this.apiUrl);
  }

  create(data: PersonaRequest): Observable<PersonaResponse> {
    return this.http.post<PersonaResponse>(this.apiUrl, data);
  }

  update(codper: number, data: PersonaRequest): Observable<PersonaResponse> {
    return this.http.put<PersonaResponse>(`${this.apiUrl}/${codper}`, data);
  }

  delete(codper: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${codper}`);
  }

  buscar(filtro: string, tipo: string, estado: string, pagina: number): Observable<Pagina<PersonaResponse>> {
    return this.http.get<Pagina<PersonaResponse>>(`${this.apiUrl}/buscar`, { params: { filtro, tipo, estado, pagina } });
  }

  habilitar(codper: number): Observable<PersonaResponse> {
    return this.http.put<PersonaResponse>(`${this.apiUrl}/${codper}/habilitar`, {});
  }

  subirFoto(codper: number, foto: File): Observable<{ foto: string }> {
    const data = new FormData(); data.append('foto', foto);
    return this.http.post<{ foto: string }>(`${this.apiUrl}/${codper}/foto`, data);
  }

  asignarAcceso(data: { login: string; passwd: string; codper: number }): Observable<UsuarioDTO> {
    return this.http.post<UsuarioDTO>('/api/usuarios', data);
  }


  modificarAcceso(login: string, data: { passwd?: string; rolIds?: number[] }): Observable<UsuarioDTO> {
    return this.http.put<UsuarioDTO>(`/api/usuarios/${encodeURIComponent(login)}`, data);
  }
}