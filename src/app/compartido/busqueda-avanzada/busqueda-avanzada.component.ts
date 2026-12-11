import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/laravel.service';
import { RolService } from '../../services/rol.service';

type Pestana = 'libros' | 'prestamos';

interface Columna {
  campo: string;
  titulo: string;
  ordenable: boolean;
  numero?: boolean;
}

@Component({
  selector: 'app-busqueda-avanzada',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './busqueda-avanzada.component.html',
})
export class BusquedaAvanzadaComponent implements OnInit {
  pestana: Pestana = 'libros';

  generos: any[] = [];
  estadosLibro: any[] = [];
  readonly estadosPrestamo = [
    { valor: 'activo', texto: 'Activo (sin devolver)' },
    { valor: 'devuelto', texto: 'Devuelto' },
    { valor: 'vencido', texto: 'Vencido' },
    { valor: 'con_multa', texto: 'Con multa' },
  ];

  filtros: Record<Pestana, any> = {
    libros: this.filtrosVacios('titulo', 'asc'),
    prestamos: this.filtrosVacios('fechaPrestamo', 'desc'),
  };

  readonly columnas: Record<Pestana, Columna[]> = {
    libros: [
      { campo: 'titulo', titulo: 'Título', ordenable: true },
      { campo: 'autor', titulo: 'Autor', ordenable: true },
      { campo: 'genero', titulo: 'Género', ordenable: false },
      { campo: 'anioPubli', titulo: 'Año', ordenable: true, numero: true },
      { campo: 'cantidad', titulo: 'Existencias', ordenable: true, numero: true },
      { campo: 'estado', titulo: 'Estado', ordenable: false },
      { campo: 'registro', titulo: 'Registrado', ordenable: true },
    ],
    prestamos: [
      { campo: 'titulo', titulo: 'Libro', ordenable: true },
      { campo: 'usuario', titulo: 'Usuario', ordenable: true },
      { campo: 'fechaPrestamo', titulo: 'Préstamo', ordenable: true },
      { campo: 'fechaEntrega', titulo: 'Entrega', ordenable: true },
      { campo: 'estado', titulo: 'Estado', ordenable: false },
      { campo: 'multa', titulo: 'Multa', ordenable: true, numero: true },
    ],
  };

  resultados: any[] = [];
  paginacion = { pagina: 1, ultima: 1, total: 0, desde: 0, hasta: 0 };
  cargando = false;
  private temporizador: any;

  constructor(private api: ApiService, public roles: RolService) {}

  ngOnInit(): void {
    this.api.getGeneros().subscribe((r) => (this.generos = r.data ?? []));
    this.api.getEstadosLibro().subscribe((r) => (this.estadosLibro = r.data ?? []));
    this.buscar();
  }

  get f(): any {
    return this.filtros[this.pestana];
  }

  cambiarPestana(p: Pestana): void {
    this.pestana = p;
    this.buscar();
  }

  escribiendo(): void {
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => this.buscar(1), 400);
  }

  buscar(pagina = 1): void {
    this.f.page = pagina;
    this.cargando = true;

    const peticion = this.pestana === 'libros'
      ? this.api.buscarLibros(this.f)
      : this.api.buscarPrestamos(this.f);

    peticion.subscribe({
      next: (res) => {
        this.resultados = res.data ?? [];
        this.paginacion = {
          pagina: res.current_page,
          ultima: res.last_page,
          total: res.total,
          desde: res.from ?? 0,
          hasta: res.to ?? 0,
        };
        this.cargando = false;
      },
      error: () => (this.cargando = false),
    });
  }

  ordenarPor(col: Columna): void {
    if (!col.ordenable) return;
    if (this.f.orden === col.campo) {
      this.f.dir = this.f.dir === 'asc' ? 'desc' : 'asc';
    } else {
      this.f.orden = col.campo;
      this.f.dir = 'asc';
    }
    this.buscar(1);
  }

  flecha(col: Columna): string {
    if (this.f.orden !== col.campo) return '↕';
    return this.f.dir === 'asc' ? '▲' : '▼';
  }

  limpiar(): void {
    this.filtros[this.pestana] = this.pestana === 'libros'
      ? this.filtrosVacios('titulo', 'asc')
      : this.filtrosVacios('fechaPrestamo', 'desc');
    this.buscar(1);
  }

  estadoPrestamo(p: any): { texto: string; color: string } {
    if (p.devuelto) return { texto: 'Devuelto', color: 'verde' };
    const vencido = new Date(p.fechaEntrega) < new Date(new Date().toDateString());
    return vencido ? { texto: 'Vencido', color: 'rojo' } : { texto: 'Activo', color: 'azul' };
  }

  private filtrosVacios(orden: string, dir: 'asc' | 'desc') {
    return {
      q: '', idGenero: '', autor: '', idEstadoLibro: '', estado: '',
      desde: '', hasta: '', orden, dir, page: 1, porPagina: 10,
    };
  }
}
