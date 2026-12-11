import { RolService } from '../../../services/rol.service';
import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../../services/laravel.service';
import { Libro, Genero  } from '../../../../models/alphaSystem.models';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs/operators';
import {
  AnimationOptions
} from 'ngx-lottie';
import { LocalstorageService } from '../../../localstorage.service';
import { Location } from '@angular/common';
import { ViewportScroller } from '@angular/common';
import { Router } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';

@Component({
  selector: 'app-libro-detalles',
  standalone: false,
  templateUrl: './libro-detalles.component.html',
  styleUrl: './libro-detalles.component.scss'
})
export class LibroDetallesComponent implements OnInit {

  libro: Libro | null = null;
  sinopsis = 'Cargando sinopsis…';
  generoNombre = '';
  loading = true;
  ruta: string = 'http://localhost:8000/storage/';
  sinopsisLoading = true;
  infoGoogleLoading = true;
  calificacionLibro: number | null = null;
  paginasLibro: number | null = null;
  iconoGoogle = 'assets/googleBook.png';
  iconoOpenAi = 'assets/OpenAI.png';
  libroGenero: Libro[] = [];
  libroAutor: Libro[] = [];
  books: Libro[] = [];
  previewLink: string | null = null;
  viewability: string | null = null;
  webReaderLink: string | null = null;
  showPreviewDialog = false;
  previewUrl: string | null = null;
  mostrarPreview = false;

  options: AnimationOptions = {
    path: 'assets/spinner.json',
    loop: true,
    autoplay: true
  };

  options2: AnimationOptions = {
    path: 'assets/cargar.json',
    loop: true,
    autoplay: true
  };

  options1: AnimationOptions = {
    path: 'assets/loaderAi.json',
    loop: true,
    autoplay: true
  };

  responsiveOptions: any[] = [
    {
        breakpoint: '1400px',
        numVisible: 2,
        numScroll: 1
    },
    {
        breakpoint: '1199px',
        numVisible: 3,
        numScroll: 1
    },
    {
        breakpoint: '767px',
        numVisible: 2,
        numScroll: 1
    },
    {
        breakpoint: '575px',
        numVisible: 1,
        numScroll: 1
    }
];

  constructor(
    private route: ActivatedRoute,
    private api: ApiService,
    private localStorage: LocalstorageService,
    private location: Location,
    private scroller: ViewportScroller,
    private router: Router,
    private confirmationService: ConfirmationService,
  private messageService: MessageService,
    public roles: RolService
  ) {}

  apartando = false;
  mensajeReserva = '';
  reservaOk = false;

  apartarLibro(): void {
    if (!this.roles.haySesion) {
      this.router.navigate(['/login']);
      return;
    }
    if (!this.libro) return;

    this.apartando = true;
    this.api.reservarLibro(this.libro.isbn).subscribe({
      next: (res: any) => {
        this.reservaOk = true;
        this.mensajeReserva = res.mensaje;
        this.apartando = false;
      },
      error: (err: any) => {
        this.reservaOk = false;
        this.mensajeReserva = err?.mensaje ?? err?.message ?? 'No se pudo apartar el libro';
        this.apartando = false;
      },
    });
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
    const isbn = params.get('libroId');
    if (!isbn) {
      console.error('No se recibió ISBN en la ruta');
      this.loading = false;
      return;
    }
    this.loading = true;
    this.loadBook(isbn);
  });

}

goToAndReload(isbn: string) {
  this.router.navigate(['/libro', isbn]);
}

private loadBook(isbn: string) {

  this.scroller.scrollToPosition([0, 0]);

  this.loading = true;
  this.sinopsisLoading = this.infoGoogleLoading = true;
  this.libro = null;
  this.sinopsis = '';
  this.generoNombre = '';
  this.calificacionLibro = this.paginasLibro = null;
  this.libroGenero = [];
  this.libroAutor = [];
  this.books = [];

  this.api.getLibro(isbn)
    .pipe(finalize(() => this.loading = false))
    .subscribe({
      next: res => {
        this.libro = (res as any).data || (res as Libro);
        if (!this.libro) { return; }
        this.fetchGenero(this.libro.idGenero);
        this.fetchSinopsis(this.libro.titulo, this.libro.autor);
        this.fetchInfoGoogle(this.libro.titulo, this.libro.autor);
        
        this.loadRelated(this.libro.idGenero, this.libro.autor);
      },
      error: err => console.error('Error cargando el libro:', err)
    });
}

private loadRelated(idGenero: number, autor: string) {
  this.api.getLibros()
    .subscribe({
      next: res => {
        this.books = (res as any).data || res;

        const currentIsbn = this.libro?.isbn;

        this.libroGenero = this.books.filter(b =>
          b.idGenero === idGenero &&
          b.isbn !== currentIsbn
        );

        this.libroAutor = this.books.filter(b =>
          b.autor === autor &&
          b.isbn !== currentIsbn
        );
      },
      error: err => {
        console.error('Error al cargar libros relacionados:', err);
      }
    });
}

  private fetchSinopsis(titulo: string, autor: string) {
  const isbn = this.libro?.isbn || `${titulo}-${autor}`;
  const cacheKey = `sinopsis_${isbn}`;

  const cache = this.localStorage.getItem(cacheKey);
  if (cache) {
    this.sinopsis = cache;
    this.sinopsisLoading = false;
    return;
  }

  this.sinopsisLoading = true;
  this.sinopsis = '';

  this.api.generarSinopsis(titulo, autor)
    .pipe(finalize(() => {
      this.sinopsisLoading = false;
    }))
    .subscribe({
      next: (r: any) => {
        const texto = r.sinopsis.trim();
        this.sinopsis = texto;

        this.localStorage.setItem(cacheKey, texto);
      },
      error: () => {
        this.sinopsis = 'No se pudo generar la sinopsis.';
      }
    });
}

  private fetchGenero(idGenero: number) {
    this.api.getGenero(idGenero)
      .subscribe({
        next: (g: Genero) => {
          this.generoNombre = g.nombreGenero;
        },
        error: () => {
          this.generoNombre = 'Desconocido';
        }
      });
  }

  private fetchInfoGoogle(titulo: string, autor: string) {
  this.infoGoogleLoading = true;
  this.api.getLibroDesdeGoogle(titulo, autor)
    .pipe(finalize(() => this.infoGoogleLoading = false))
    .subscribe({
      next: (info) => {
         console.log('📚 Respuesta completa de Google Books:', info);
        this.calificacionLibro = info.calificacion ?? null;
        this.paginasLibro = info.paginas ?? null;
        this.previewLink = info.previewLink ?? null;
        this.viewability = info.viewability ?? null;
        this.webReaderLink = info.webReaderLink ?? null;
        this.previewUrl = this.previewLink || this.webReaderLink;
      },
      error: (err) => {
        console.warn('No se pudo obtener información de Google Books:', err);
        this.calificacionLibro = null;
        this.paginasLibro = null;
        this.webReaderLink = null;
      }
    });
}

volverAtras(): void {
  this.location.back();
}

abrirConfirmacionGoogle(event: Event) {
  if (!this.webReaderLink && !this.previewLink) {
    this.messageService.add({ severity: 'warn', summary: 'Sin vista previa', detail: 'Este libro no cuenta con previsualización.' });
    return;
  }

  this.confirmationService.confirm({
    target: event.target as EventTarget,
    message: 'Serás redirigido a Google Books para ver una vista previa del libro.',
    header: 'Redirección externa',
    icon: 'pi pi-external-link',
    acceptLabel: 'Ir a Google Books',
    rejectLabel: 'Cancelar',
    acceptButtonProps: {
      severity: 'info',
    },
    rejectButtonProps: {
      severity: 'secondary',
    },
    accept: () => {
      window.open(this.webReaderLink || this.previewLink!, '_blank');
    },
  });
}

}
