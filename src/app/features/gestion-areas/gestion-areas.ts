import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, of } from 'rxjs';
import { AreasService, AreasResponse, Pagina } from '../../core/services/areas.service';
import { apiError } from '../../core/services/api-error';
import { ExitoService } from '../../core/services/exito.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-gestion-areas',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmDialog],
  templateUrl: './gestion-areas.html',
  styleUrl: './gestion-areas.css'
})
export class GestionAreas implements OnInit {
  private areasService = inject(AreasService);
  private exito = inject(ExitoService);

  resultado = signal<Pagina<AreasResponse> | null>(null);
  cargando = signal(false);
  error = signal('');

  // Filtros
  filtro = '';
  estado = 'activos';
  pagina = 1;

  // Modal
  formArea = signal<{ coda: number | null; nombre: string;nivel:number } | null>(null);////////////////////////////////////////
  errorModal = signal('');

  // Confirmación B-5
  confirmacion = signal<{ mensaje: string; accion: () => Observable<unknown>; alTerminar: () => void } | null>(null);
  procesando = signal(false);

  ngOnInit(): void {
    this.cargar();
  }

 cargar(pagina = this.pagina) {
  this.cargando.set(true);
  this.areasService.buscar(this.filtro.trim(), this.estado, pagina).subscribe({
    next: r => {
      // Si la página está vacía y hay páginas anteriores, retrocedemos
      if (!r.contenido.length && r.paginas > 0 && pagina > r.paginas) { 
        this.cargar(r.paginas); 
        return; 
      }
      
      // ACTUALIZAMOS LA VARIABLE LOCAL CON LA PÁGINA QUE VIENE DEL BACKEND
      this.pagina = r.pagina; 
      
      this.resultado.set(r); 
      this.error.set(''); 
      this.cargando.set(false);
    },
    error: e => { 
      this.error.set(apiError(e)); 
      this.cargando.set(false); 
    }
  });
}

  filtrar() { this.cargar(1); }

  get paginas(): number[] {
    const total = this.resultado()?.paginas ?? 0;
    const inicio = Math.max(1, Math.min(this.pagina - 2, total - 4));
    return Array.from({ length: Math.min(5, total) }, (_, i) => inicio + i);
  }

  // --- B-6-1 Adicionar / B-6-2 Modificar ---










  abrirNuevaArea() {
    this.errorModal.set('');
    this.formArea.set({ coda: null, nombre: '' ,nivel:1});/////////////////////////////
  }

  editarArea(area: AreasResponse) {
    this.errorModal.set('');
    this.formArea.set({ coda: area.coda, nombre: area.nombre ,nivel:area.nivel});///////////////////////////////////
  }

  cerrarModal() {
    if (!this.procesando()) this.formArea.set(null);
  }

  guardarArea() {
    const f = this.formArea()!;
    if (!f.nombre.trim()) {
      this.errorModal.set('El nombre del área es obligatorio.');
      return;
    }

    const mensaje = f.coda ? '¿Seguro de modificar el área?' : '¿Seguro de guardar el área?';
    
    this.confirmar(mensaje, () => {
      return f.coda 
        ? this.areasService.update(f.coda, f )/////////////////cambeu
        : this.areasService.create(f);///////////////////////
    }, () => this.formArea.set(null));
  }

  // --- Eliminar / Habilitar ---
  eliminarArea(area: AreasResponse) {
    this.confirmar('¿Seguro de eliminar el área?', () => this.areasService.delete(area.coda));
  }

  habilitarArea(area: AreasResponse) {
    this.confirmar('¿Seguro de habilitar el área?', () => this.areasService.habilitar(area.coda));
  }

  // --- B-5 Confirmación ---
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
        this.exito.mostrar();
        this.cargar();
      },
      error: e => {
        this.procesando.set(false);
        this.confirmacion.set(null);
        (this.formArea() ? this.errorModal : this.error).set(apiError(e));
        this.cargar();
      }
    });
  }

  cancelarConfirmacion() {
    if (!this.procesando()) this.confirmacion.set(null);
  }
}