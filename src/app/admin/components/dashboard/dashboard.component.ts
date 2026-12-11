import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../services/laravel.service';

interface Estadisticas {
  anio: number;
  resumen: {
    prestamosAnio: number;
    prestamosActivos: number;
    multasPendientes: number;
    multasCobradas: number;
    reservasActivas: number;
  };
  prestamosPorMes: { mes: string; total: number }[];
  librosMasPrestados: { isbn: string; titulo: string; autor: string; total: number }[];
  usuariosConMasMultas: {
    idUsr: number; nombre: string; correoUsr: string;
    numMultas: number; montoTotal: number; montoPendiente: number;
  }[];
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  anio = new Date().getFullYear();
  anios: number[] = [];
  datos: Estadisticas | null = null;
  cargando = false;
  exportando: 'pdf' | 'excel' | null = null;
  error = '';

  constructor(private api: ApiService) {
    for (let a = this.anio; a >= this.anio - 4; a--) this.anios.push(a);
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.api.getEstadisticas(this.anio).subscribe({
      next: (res) => {
        this.datos = res.data;
        this.cargando = false;
      },
      error: () => {
        this.error = 'No se pudieron cargar las estadísticas.';
        this.cargando = false;
      },
    });
  }

  get maxMes(): number {
    return Math.max(1, ...(this.datos?.prestamosPorMes.map((m) => m.total) ?? [0]));
  }

  get maxLibro(): number {
    return Math.max(1, ...(this.datos?.librosMasPrestados.map((l) => l.total) ?? [0]));
  }

  porcentaje(valor: number, max: number): number {
    return Math.round((valor / max) * 100);
  }

  exportar(formato: 'pdf' | 'excel'): void {
    this.exportando = formato;
    this.api.exportarDashboard(this.anio, formato).subscribe({
      next: (archivo) => {
        const extension = formato === 'pdf' ? 'pdf' : 'csv';
        this.descargar(archivo, `dashboard-alpha-system-${this.anio}.${extension}`);
        this.exportando = null;
      },
      error: () => {
        this.error = 'No se pudo generar el archivo.';
        this.exportando = null;
      },
    });
  }

  private descargar(archivo: Blob, nombre: string): void {
    const url = URL.createObjectURL(archivo);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    a.click();
    URL.revokeObjectURL(url);
  }
}
