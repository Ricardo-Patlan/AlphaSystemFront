

import { Component, OnInit } from '@angular/core';
import {
  SelectItem,
  FilterMetadata,
  FilterMatchMode,
  ConfirmationService,
  MessageService
} from 'primeng/api';
import { Router } from '@angular/router';
import { Genero, Libro } from '../../../../models/alphaSystem.models';
import { ApiService } from '../../../services/laravel.service';
import { AnimationOptions } from 'ngx-lottie';
import { MenuItem } from 'primeng/api';
import {
  trigger,
  state,
  style,
  animate,
  transition
} from '@angular/animations';

@Component({
  selector: 'app-lista-libros',
  templateUrl: './lista-libros.component.html',
  styleUrls: ['./lista-libros.component.scss'],
  standalone: false,
  animations: [
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-20px)' }),
        animate('500ms ease-out',
          style({ opacity: 1, transform: 'translateY(0)' })
        )
      ]),
      transition(':leave', [
        animate('500ms ease-in',
          style({ opacity: 0, transform: 'translateY(-20px)' })
        )
      ])
    ]),
    trigger('fadeSimple', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('400ms ease-in',
          style({ opacity: 1 })
        )
      ]),
      transition(':leave', [
        animate('400ms ease-out',
          style({ opacity: 0 })
        )
      ])
    ])
  ]
})
export class ListaLibrosComponent implements OnInit {
  libros: Libro[] = [];
  loading = true;
  items: MenuItem[] = [];
  genreMap: { [key: number]: string } = {};

  rows = 8;
  filters: { [s: string]: FilterMetadata } = {};

  statusOptions: SelectItem[] = [];               
  estadosLibroMap: { [id: number]: string } = {}; 

  estadosLibro: { [key: number]: string } = {
    1: 'Disponible',
    2: 'Prestado',
    3: 'Dañado',
    4: 'Extraviado',
    5: 'Eliminado',
    6: 'No disponible'
  };

  genreOptions: SelectItem[] = [];

  spinner: AnimationOptions = {
    path: 'assets/spinner.json',
    loop: true,
    autoplay: true
  };

  constructor(
    private api: ApiService,
    private confirmationService: ConfirmationService,
    private msg: MessageService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.filters = {
      global: { value: null, matchMode: FilterMatchMode.CONTAINS },
      isbn: { value: null, matchMode: FilterMatchMode.CONTAINS },
      titulo: { value: null, matchMode: FilterMatchMode.CONTAINS },
      autor: { value: null, matchMode: FilterMatchMode.CONTAINS },
      edicion: { value: null, matchMode: FilterMatchMode.CONTAINS },
      cantidad: {
        value: null,
        matchMode: FilterMatchMode.GREATER_THAN_OR_EQUAL_TO
      },
      idEstadoLibro: {
        value: null,
        matchMode: FilterMatchMode.EQUALS
      },
      idGenero: { value: null, matchMode: FilterMatchMode.EQUALS }
    };

    this.api.getEstadosLibro().subscribe({
      next: (res: any) => {
        const lista: { idEstadoU: number; estadoLibro: string }[] = res.data ?? res;

        this.statusOptions = lista.map(e => ({ label: e.estadoLibro, value: e.idEstadoU }));

        this.estadosLibroMap = lista.reduce((acc, e) => {
          acc[e.idEstadoU] = e.estadoLibro;
          return acc;
        }, {} as { [id: number]: string });
      },
      error: () =>
        this.msg.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los estados.' })
    });

    this.genreOptions = Object.entries(this.genreMap).map(([key, label]) => ({
      label,
      value: +key
    }));

    this.api.getLibros().subscribe({
      next: (res: any) => {
        this.libros = res.data || res;
        this.loading = false;
      },
      error: () => {
        this.msg.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo cargar la lista de libros.'
        });
        this.loading = false;
      }
    });

    this.items = [
            {
                label: 'Agregar Libro',
                icon: 'pi pi-file-plus',
                command: () => {
                    this.router.navigate(['/admin/app-crear-libro']);
                },
            },
        ];

        this.api.getGeneros().subscribe({
      next: (res: any) => {
        const lista: Genero[] = res.data || res;
       this.genreOptions = lista.map(g => ({
         label: g.nombreGenero,
         value: g.idGenero
       }));
       this.genreMap = lista.reduce((acc, g) => {
         acc[g.idGenero] = g.nombreGenero;
         return acc;
       }, {} as { [key: number]: string });
     },
     error: () => this.msg.add({
       severity: 'error',
       summary: 'Error',
       detail: 'No se pudieron cargar géneros.'
     })
   });
  }

  viewDetails(isbn: string) {
    this.router.navigate(['/admin/libro', isbn]);
  }

  getSeverity(value: number) {
    return value === 1 ? 'success' : 'danger';
  }

  estadoLabel(id?: number): string {
    return id != null ? (this.estadosLibroMap[id] ?? 'Desconocido') : 'Desconocido';
  }

  getSeverityById(id?: number): 'success' | 'warn' | 'danger' | 'secondary' {
    const label = this.estadoLabel(id).toLowerCase();
    if (label.includes('elimin')) return 'danger';
    if (label.includes('dañ') || label.includes('extravi')) return 'danger';
    if (label.includes('prestado')) return 'warn';
    if (label.includes('no disponible')) return 'secondary';
    if (label.includes('disponible')) return 'success';
    return 'secondary';
  }

  isEliminado(libro: Libro): boolean {
    return this.estadoLabel(libro.idEstadoLibro).toLowerCase().includes('elimin');
  }

  confirmarAccionLibro(event: Event, libro: Libro) {
    const isDeleted = this.isEliminado(libro);
    this.confirmationService.confirm({
      target: event.target as EventTarget,
      header: 'Confirmación',
      message: isDeleted
        ? '¿Restaurar este libro a Disponible?'
        : '¿Eliminar este libro?',
      icon: 'pi pi-info-circle',
      acceptLabel: 'Sí',
      rejectLabel: 'No',
      accept: () => (isDeleted ? this.restaurarLibro(libro.isbn) : this.eliminarLibro(libro.isbn))
    });
    event.stopPropagation();
  }

  private eliminarLibro(isbn: string) {
    this.api.eliminarLibroVirtual(isbn).subscribe({
      next: (res) => {
        this.msg.add({
          severity: res.estatus === 1 ? 'success' : 'error',
          summary: res.estatus === 1 ? 'Eliminado' : 'Error',
          detail: res.estatus === 1 ? 'Libro eliminado.' : (res.mensaje || 'No se pudo eliminar.')
        });
        this.ngOnInit();
      }
    });
  }

  private restaurarLibro(isbn: string) {
    this.api.restaurarLibro(isbn).subscribe({
      next: (res) => {
        this.msg.add({
          severity: res.estatus === 1 ? 'success' : 'error',
          summary: res.estatus === 1 ? 'Restaurado' : 'Error',
          detail: res.estatus === 1 ? 'Libro restaurado.' : (res.mensaje || 'No se pudo restaurar.')
        });
        this.ngOnInit();
      }
    });
  }
}
