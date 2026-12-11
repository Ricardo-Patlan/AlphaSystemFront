import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../../services/laravel.service';

@Component({
  selector: 'app-mis-reservas',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './mis-reservas.component.html',
})
export class MisReservasComponent implements OnInit {
  reservas: any[] = [];
  notificaciones: any[] = [];
  noLeidas = 0;
  mensaje = '';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.api.getMisReservas().subscribe((res) => (this.reservas = res.data ?? []));
    this.api.getNotificaciones().subscribe((res) => {
      this.notificaciones = res.data ?? [];
      this.noLeidas = res.noLeidas ?? 0;
    });
  }

  cancelar(reserva: any): void {
    if (!confirm(`¿Cancelar tu reserva de "${reserva.libro?.titulo}"?`)) return;
    this.api.cancelarReserva(reserva.idReserva).subscribe({
      next: (res) => {
        this.mensaje = res.mensaje;
        this.cargar();
      },
      error: (err) => (this.mensaje = err?.mensaje ?? 'No se pudo cancelar'),
    });
  }

  marcarLeida(n: any): void {
    if (n.leida) return;
    this.api.marcarNotificacionLeida(n.id).subscribe(() => {
      n.leida = true;
      this.noLeidas = Math.max(0, this.noLeidas - 1);
    });
  }

  marcarTodas(): void {
    this.api.marcarTodasLeidas().subscribe(() => {
      this.notificaciones.forEach((n) => (n.leida = true));
      this.noLeidas = 0;
    });
  }

  colorEstado(estado: string): string {
    return { pendiente: 'naranja', notificada: 'azul', atendida: 'verde', cancelada: 'gris' }[estado] ?? '';
  }

  textoEstado(estado: string): string {
    return {
      pendiente: 'En espera',
      notificada: '¡Disponible!',
      atendida: 'Prestado',
      cancelada: 'Cancelada',
    }[estado] ?? estado;
  }
}
