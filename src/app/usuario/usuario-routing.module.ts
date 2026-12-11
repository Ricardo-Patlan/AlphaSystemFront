import { MisReservasComponent } from './components/mis-reservas/mis-reservas.component';
import { BusquedaAvanzadaComponent } from '../compartido/busqueda-avanzada/busqueda-avanzada.component';
import { authGuard } from '../auth.guard';
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { NavbarUsuarioComponent } from './components/navbar-usuario/navbar-usuario.component';
import { PerfilUsuarioComponent } from './components/perfil-usuario/perfil-usuario.component';
import { PrestamosComponent } from './components/prestamos/prestamos.component';
import { ListaLibrosComponent } from './components/lista-libros/lista-libros.component';

const routes: Routes = [
  {
    path: '',
    component: NavbarUsuarioComponent,
    children: [
      {
        path: 'perfil',
        component: PerfilUsuarioComponent
      },
      {
        path: 'prestamos',
        component: PrestamosComponent,
        canActivate: [authGuard],
        data: { roles: ['usuario'] }
      },
      {
        path: 'libros',
        component: ListaLibrosComponent,
        canActivate: [authGuard],
        data: { roles: ['usuario'] }
      },
      {
        path: 'reservas',
        component: MisReservasComponent,
        canActivate: [authGuard],
        data: { roles: ['usuario'] }
      },
      {
        path: 'busqueda',
        component: BusquedaAvanzadaComponent,
        canActivate: [authGuard],
        data: { roles: ['usuario'] }
      },
      {
        path: '**',
        redirectTo: 'perfil'
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class UsuarioRoutingModule { }
