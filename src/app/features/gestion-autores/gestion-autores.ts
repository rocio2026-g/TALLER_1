import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { AutoresService, AutoresResponse, Pagina } from '../../core/services/autores.service';
import { apiError } from '../../core/services/api-error';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-gestion-autores',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmDialog],
  templateUrl: './gestion-autores.html',
  styleUrl: './gestion-autores.css'
})
export class GestionAutores implements OnInit {
  private service = inject(AutoresService);
  resultado = signal<Pagina<AutoresResponse> | null>(null);
  cargando = signal(false);
  error = signal('');
  filtro = ''; estado = 'activos'; pagina = 1;


   mensajeExito = signal('');

  // Formulario
  formItem = signal<{ id: number | null; nombre: string; ap: string; am: string; genero: string } | null>(null);
  errorModal = signal('');
  // Ícono V: datos para mostrar en diálogo de ver autor
  infoAutor = signal<{ etiqueta: string; valor: string }[] | null>(null);
  confirmacion = signal<{ mensaje: string; accion: () => Observable<unknown>; alTerminar: () => void } | null>(null);
  procesando = signal(false);

  ngOnInit(): void { this.cargar(); }

  cargar(pagina = this.pagina) {
    this.cargando.set(true);
    this.service.buscar(this.filtro.trim(), this.estado, pagina).subscribe({
      next: r => {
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

  apellidosNombres(a: AutoresResponse): string { return [a.ap, a.am, a.nombre].filter(Boolean).join(' '); }

  abrirNuevo() { this.errorModal.set(''); this.formItem.set({ id: null, nombre: '', ap: '', am: '', genero: 'M' }); }
  editar(item: AutoresResponse) { this.errorModal.set(''); this.formItem.set({ id: item.coda, nombre: item.nombre, ap: item.ap || '', am: item.am || '', genero: item.genero || 'M' }); }
  cerrarModal() { if (!this.procesando()) this.formItem.set(null); }

  guardar() {
    const f = this.formItem()!;
    if (!f.nombre.trim()) { this.errorModal.set('El nombre es obligatorio.'); return; }
    const payload = { nombre: f.nombre.trim(), ap: f.ap.trim(), am: f.am.trim(), genero: f.genero };
    const msg = f.id ? '¿Seguro de modificar el autor?' : '¿Seguro de guardar el autor?';
    this.confirmar(msg, () => {
      return f.id ? this.service.update(f.id, payload) : this.service.create(payload);
    }, () => this.formItem.set(null));
  }

  eliminar(item: AutoresResponse) { this.confirmar('¿Seguro de eliminar el autor?', () => this.service.delete(item.coda)); }
  habilitar(item: AutoresResponse) { this.confirmar('¿Seguro de habilitar el autor?', () => this.service.habilitar(item.coda)); }
  verAutor(item: AutoresResponse) {
    this.infoAutor.set([
      { etiqueta: 'Autor', valor: [item.ap, item.am, item.nombre].filter(Boolean).join(' ') },
      { etiqueta: 'Género', valor: item.genero === 'M' ? 'Masculino' : 'Femenino' },
      { etiqueta: 'Estado', valor: item.estado === 1 ? 'Activo' : 'Baja' },
      { etiqueta: 'Código', valor: String(item.coda) }
    ]);
  }

  cerrarInfoAutor() { this.infoAutor.set(null); }

  private confirmar(mensaje: string, peticion: () => Observable<unknown>, alTerminar: () => void = () => {}) {
    this.confirmacion.set({ mensaje, accion: peticion, alTerminar });
  }
  aceptarConfirmacion() {
     const c = this.confirmacion();
    if (!c || this.procesando()) return;
    this.procesando.set(true);
    
    c.accion().subscribe({
      next: () => { 
        this.procesando.set(false); 
        this.confirmacion.set(null); 
        c.alTerminar(); 
        this.cargar(); 

        //mensaje
        this.mensajeExito.set('Se realizó correctamente.');
        setTimeout(() => this.mensajeExito.set(''), 3000);
      },
      error: e => { 
        this.procesando.set(false); 
        this.confirmacion.set(null); 
        (this.formItem() ? this.errorModal : this.error).set(apiError(e)); 
        this.cargar(); 
      }
    });
  }
  
  cancelarConfirmacion() { if (!this.procesando()) this.confirmacion.set(null); }
}