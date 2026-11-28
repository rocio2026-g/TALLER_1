import { EMPTY, Observable, expand, map, reduce } from 'rxjs';

export interface PaginaGenerica<T> { contenido: T[]; pagina: number; paginas: number; }

/**
 * Recorre todas las páginas de un endpoint /buscar y junta los resultados.

 */
export function todasLasPaginas<T>(pedir: (pagina: number) => Observable<PaginaGenerica<T>>): Observable<T[]> {
  return pedir(1).pipe(
    expand(r => (r.pagina < r.paginas ? pedir(r.pagina + 1) : EMPTY)),
    map(r => r.contenido),
    reduce((todos, pagina) => todos.concat(pagina), [] as T[])
  );
}

/** Fecha local 'yyyy-MM-dd'. toISOString() usa UTC y en Bolivia (UTC-4) da el día siguiente después de las 20:00. */
export function fechaLocal(fecha: Date = new Date()): string {
  const d = (n: number) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${d(fecha.getMonth() + 1)}-${d(fecha.getDate())}`;
}

/** Quita los parámetros vacíos para no mandar "null" o "" al backend. */
export function params(obj: Record<string, string | number | null | undefined>): Record<string, string | number> {
  const r: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(obj)) if (v !== null && v !== undefined && v !== '') r[k] = v;
  return r;
}
