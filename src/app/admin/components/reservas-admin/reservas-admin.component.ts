import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../services/laravel.service';

@Component({
  selector: 'app-reservas-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reservas-admin.component.html',
})
export class ReservasAdminComponent implements OnInit {
  reservas: any[] = [];
  estado = '';
  cargando = false;
  mensaje = '';

  readonly estados = [
    { valor: '', texto: 'Todas' },
    { valor: 'pendiente', texto: 'Pendientes' },
    { valor: 'notificada', texto: 'Notificadas' },
    { valor: 'atendida', texto: 'Atendidas' },
    { valor: 'cancelada', texto: 'Canceladas' },
  ];

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.api.getReservas(this.estado).subscribe({
      next: (res) => {
        this.reservas = res.data ?? [];
        this.cargando = false;
      },
      error: () => (this.cargando = false),
    });
  }

  cancelar(reserva: any): void {
    if (!confirm(`¿Cancelar la reserva de "${reserva.libro?.titulo}" de ${reserva.usuario?.nombreUsr}?`)) return;

    this.api.cancelarReserva(reserva.idReserva).subscribe({
      next: (res) => {
        this.mensaje = res.mensaje;
        this.cargar();
      },
      error: (err) => (this.mensaje = err?.mensaje ?? 'No se pudo cancelar la reserva'),
    });
  }

  colorEstado(estado: string): string {
    return { pendiente: 'naranja', notificada: 'azul', atendida: 'verde', cancelada: 'gris' }[estado] ?? '';
  }
}
