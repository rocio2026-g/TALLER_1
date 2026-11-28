import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TextosService, TextosResponse } from '../../core/services/textos.service';
import { AutoresService, AutoresResponse } from '../../core/services/autores.service';
import { AreasService, AreasResponse } from '../../core/services/areas.service';
import { EditorialesService, EditorialesResponse } from '../../core/services/editoriales.service';
import { TiposService, TiposResponse } from '../../core/services/tipos.service';
import { apiError } from '../../core/services/api-error';
import { todasLasPaginas } from '../../core/services/util';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-busqueda-digital',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './busqueda-digital.html',
  styleUrl: './busqueda-digital.css'
})
export class BusquedaDigital implements OnInit {
  private textosService = inject(TextosService);
  private autoresService = inject(AutoresService);
  private areasService = inject(AreasService);
  private editorialesService = inject(EditorialesService);
  private tiposService = inject(TiposService);

  // Combos
  autores = signal<AutoresResponse[]>([]);
  areas = signal<AreasResponse[]>([]);
  editoriales = signal<EditorialesResponse[]>([]);
  tipos = signal<TiposResponse[]>([]);

  // Filtros (todos opcionales)
  filtroTitulo = '';
  filtroAutor: number | null = null;
  filtroArea: number | null = null;
  filtroEditorial: number | null = null;
  filtroTipo: number | null = null;

  // Resultados (una página del backend)
  resultados = signal<TextosResponse[]>([]);
  cargando = signal(false);
  error = signal('');
  buscado = signal(false);

  // Paginación (la hace el backend)
  pagina = 1;
  totalPaginas = 1;
  total = 0;
  TAMANO_PAGINA = 15;

  ngOnInit() {
    this.cargarCombos();
  }

  cargarCombos() {
    forkJoin({
      autores: todasLasPaginas(p => this.autoresService.buscar('', 'activos', p)),
      areas: todasLasPaginas(p => this.areasService.buscar('', 'activos', p)),
      editoriales: todasLasPaginas(p => this.editorialesService.buscar('', 'activos', p)),
      tipos: todasLasPaginas(p => this.tiposService.buscar('', 'activos', p))
    }).subscribe({
      next: (r) => {
        this.autores.set(r.autores);
        this.areas.set(r.areas);
        this.editoriales.set(r.editoriales);
        this.tipos.set(r.tipos);
      }
    });
  }

  buscar() { this.irA(1); }

  /** Antes solo se pedía la página 1 de textos y se filtraba en el navegador: faltaban resultados. */
  irA(pagina: number) {
    this.cargando.set(true);
    this.buscado.set(true);
    this.error.set('');
    this.textosService.buscar({
      filtro: this.filtroTitulo.trim(), estado: 'activos', autor: this.filtroAutor,
      coda: this.filtroArea, code: this.filtroEditorial, codtipo: this.filtroTipo
    }, pagina).subscribe({
      next: (r) => {
        this.resultados.set(r.contenido);
        this.pagina = r.pagina;
        this.totalPaginas = Math.max(r.paginas, 1);
        this.total = r.total;
        this.TAMANO_PAGINA = r.tamano;
        this.cargando.set(false);
      },
      error: e => {
        this.error.set(apiError(e));
        this.cargando.set(false);
      }
    });
  }

  get resultadosPaginados(): TextosResponse[] {
    return this.resultados();
  }

  get paginas(): number[] {
    const inicio = Math.max(1, Math.min(this.pagina - 2, this.totalPaginas - 4));
    return Array.from({ length: Math.min(5, this.totalPaginas) }, (_, i) => inicio + i);
  }

  limpiar() {
    this.filtroTitulo = '';
    this.filtroAutor = null;
    this.filtroArea = null;
    this.filtroEditorial = null;
    this.filtroTipo = null;
    this.resultados.set([]);
    this.total = 0;
    this.buscado.set(false);
  }


  verDocumento(item: TextosResponse) {
    const tipoConDoc = item.tipos.find(t => t.docum);
    if (tipoConDoc) {
      window.open(this.textosService.urlDocumento(item.codt, tipoConDoc.codtipo), '_blank');
    }
  }
}
