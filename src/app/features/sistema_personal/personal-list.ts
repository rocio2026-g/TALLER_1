import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, of, switchMap, tap } from 'rxjs';
import { Pagina, PersonaRequest, PersonaResponse, PersonaService } from '../../core/services/persona.service';
import { apiError } from '../../core/services/api-error';
import { ExitoService } from '../../core/services/exito.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';

interface FormPersona { ci: number | null; nombre: string; ap: string; am: string; genero: string; tipoper: string; estado: number; telefonos: string[]; }
interface FormAcceso { persona: PersonaResponse; nuevo: boolean; login: string; passwd: string; repetir: string; }

const FOTO_DEFECTO = '/foto-defecto.svg';


@Component({
  selector: 'app-personal-list',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmDialog],
  templateUrl: './personal-list.html',
  styleUrl: './personal-list.css'
})
export class PersonalList implements OnInit {
  private personaService = inject(PersonaService);
  private exito = inject(ExitoService);

  resultado = signal<Pagina<PersonaResponse> | null>(null);
  cargando = signal(false);
  error = signal('');

  filtro = '';
  tipo = 'T';
  estado = 'activos';
  pagina = 1;

  // B-4.1 / B-4.2
  formPersona = signal<FormPersona | null>(null);
  codperEnEdicion: number | null = null;
  fotoNueva: File | null = null;
  fotoActual = '';
  // B-4.5 / B-4.6
  formAcceso = signal<FormAcceso | null>(null);
  // Ícono V: ficha para ver o imprimir
  ficha = signal<PersonaResponse | null>(null);
  errorModal = signal('');
  // B-5
  confirmacion = signal<{ mensaje: string; accion: () => Observable<unknown>; alTerminar: () => void } | null>(null);
  procesando = signal(false);

  ngOnInit(): void {
    this.cargar();
  }

  cargar(pagina = this.pagina) {
    this.cargando.set(true);
    this.personaService.buscar(this.filtro.trim(), this.tipo, this.estado, pagina).subscribe({
      next: r => {
        // Si la página quedó vacía tras una baja, se retrocede a la última con datos.
        if (!r.contenido.length && r.paginas > 0 && pagina > r.paginas) { this.cargar(r.paginas); return; }
        this.pagina = r.pagina; this.resultado.set(r); this.error.set(''); this.cargando.set(false);
      },
      error: e => { this.error.set(apiError(e)); this.cargando.set(false); }
    });
  }
  filtrar() { this.cargar(1); }

  get paginas(): number[] {
    const total = this.resultado()?.paginas ?? 0;
    const inicio = Math.max(1, Math.min(this.pagina - 2, total - 4));
    return Array.from({ length: Math.min(5, total) }, (_, i) => inicio + i);
  }

  apellidosNombres(p: PersonaResponse): string { return [p.ap, p.am, p.nombre].filter(Boolean).join(' '); }
  nombreCompleto(p: PersonaResponse): string { return [p.nombre, p.ap, p.am].filter(Boolean).join(' '); }
  fotoUrl(foto?: string | null): string { return foto ? `/api/fotos/${foto}` : FOTO_DEFECTO; }
  fotoRota(event: Event) { const img = event.target as HTMLImageElement; if (!img.src.endsWith(FOTO_DEFECTO)) img.src = FOTO_DEFECTO; }


  abrirNuevaPersona() {
    this.codperEnEdicion = null; this.fotoNueva = null; this.fotoActual = ''; this.errorModal.set('');
    this.formPersona.set({ ci: null, nombre: '', ap: '', am: '', genero: 'M', tipoper: 'A', estado: 1, telefonos: [''] });
  }
  editarPersona(p: PersonaResponse) {
    this.codperEnEdicion = p.codper; this.fotoNueva = null; this.fotoActual = p.foto ?? ''; this.errorModal.set('');
    this.formPersona.set({ ci: p.ci ?? null, nombre: p.nombre, ap: p.ap ?? '', am: p.am ?? '', genero: p.genero, tipoper: p.tipoper, estado: p.estado, telefonos: p.telefonos?.length ? [...p.telefonos] : [''] });
  }
  agregarTelefono() { this.formPersona.update(f => f && { ...f, telefonos: [...f.telefonos, ''] }); }
  quitarTelefono(i: number) { this.formPersona.update(f => f && { ...f, telefonos: f.telefonos.filter((_, n) => n !== i) }); }
  cambiarTelefono(i: number, valor: string) { this.formPersona()!.telefonos[i] = valor; }
  porIndice(i: number) { return i; }
  elegirFoto(event: Event) { this.fotoNueva = (event.target as HTMLInputElement).files?.[0] ?? null; }
  cerrarPersona() { if (!this.procesando()) this.formPersona.set(null); }

  guardarPersona() {
    const f = this.formPersona()!;
    const telefonos = [...new Set(f.telefonos.map(t => t.trim()).filter(Boolean))];
    if (!f.nombre.trim()) { this.errorModal.set('El nombre es obligatorio.'); return; }
    if (f.ci !== null && (!Number.isInteger(f.ci) || f.ci <= 0)) { this.errorModal.set('La cédula debe ser un número entero positivo.'); return; }
    if (telefonos.some(t => t.length > 20 || !/^[0-9+() -]+$/.test(t))) { this.errorModal.set('Cada teléfono admite hasta 20 caracteres: dígitos, espacios, +, ( ) y guiones.'); return; }
    if (this.fotoNueva && (this.fotoNueva.size > 2 * 1024 * 1024 || !['image/png', 'image/jpeg'].includes(this.fotoNueva.type))) { this.errorModal.set('Selecciona una foto PNG o JPEG de hasta 2 MB.'); return; }
    this.errorModal.set('');
    const payload: PersonaRequest = { nombre: f.nombre.trim(), ap: f.ap.trim(), am: f.am.trim(), genero: f.genero, tipoper: f.tipoper, estado: f.estado, ci: f.ci, telefonos };
    const foto = this.fotoNueva;
    this.confirmar(this.codperEnEdicion ? '¿Seguro de modificar los datos de la persona?' : '¿Seguro de guardar los datos de la persona?',
      // Si la foto falla, la persona ya existe: un reintento debe modificarla, no duplicarla.
      () => (this.codperEnEdicion ? this.personaService.update(this.codperEnEdicion, payload) : this.personaService.create(payload))
        .pipe(tap(p => this.codperEnEdicion = p.codper), switchMap(p => foto ? this.personaService.subirFoto(p.codper, foto) : of(p))),
      () => this.formPersona.set(null));
  }

  // ---------- B-4.3 Eliminar / B-4.4 Habilitar
  eliminarPersona(p: PersonaResponse) { this.confirmar('¿Seguro de eliminar los datos de la persona?', () => this.personaService.delete(p.codper)); }
  habilitarPersona(p: PersonaResponse) { this.confirmar('¿Seguro de habilitar a la persona?', () => this.personaService.habilitar(p.codper)); }

  // ---------- B-4.5 Asignar / B-4.6 Modificar datos de acceso
  abrirAcceso(p: PersonaResponse) {
    this.errorModal.set('');
    this.formAcceso.set({ persona: p, nuevo: !p.usuario, login: p.usuario?.login ?? '', passwd: '', repetir: '' });
  }
  cerrarAcceso() { if (!this.procesando()) this.formAcceso.set(null); }
  guardarAcceso() {
    const f = this.formAcceso()!, login = f.login.trim();
    if (f.nuevo && !/^[a-zA-Z0-9._-]{1,15}$/.test(login)) { this.errorModal.set('El nombre de usuario admite hasta 15 letras, números, punto, guion y guion bajo.'); return; }
    if (f.passwd.length < 8) { this.errorModal.set('El password debe tener al menos 8 caracteres.'); return; }
    if (f.passwd !== f.repetir) { this.errorModal.set('Los passwords no coinciden.'); return; }
    this.errorModal.set('');
    this.confirmar(f.nuevo ? '¿Seguro de guardar los datos de acceso?' : '¿Seguro de modificar los datos de acceso?',
      () => f.nuevo
        ? this.personaService.asignarAcceso({ login, passwd: f.passwd, codper: f.persona.codper })
        : this.personaService.modificarAcceso(login, { passwd: f.passwd }),
      () => this.formAcceso.set(null));
  }

  // ---------- Ícono V
  rolesDe(p: PersonaResponse): string { return p.usuario?.roles?.map(r => r.nombre).join(', ') || 'Sin roles'; }
  imprimir() { window.print(); }

  // ---------- B-5
  private confirmar(mensaje: string, peticion: () => Observable<unknown>, alTerminar: () => void = () => {}) {
    this.confirmacion.set({ mensaje, accion: peticion, alTerminar });
  }
  aceptarConfirmacion() {
    const c = this.confirmacion();
    if (!c || this.procesando()) return;
    this.procesando.set(true);
    c.accion().subscribe({
      next: () => { this.procesando.set(false); this.confirmacion.set(null); c.alTerminar(); this.exito.mostrar(); this.cargar(); },
      error: e => {
        this.procesando.set(false); this.confirmacion.set(null);
        // Con un modal abierto el error se muestra dentro de él; si no, sobre la tabla.
        (this.formPersona() || this.formAcceso() ? this.errorModal : this.error).set(apiError(e));
        // La persona pudo guardarse aunque fallara la foto: se refresca la lista igualmente.
        this.cargar();
      }
    });
  }
  cancelarConfirmacion() { if (!this.procesando()) this.confirmacion.set(null); }
}
