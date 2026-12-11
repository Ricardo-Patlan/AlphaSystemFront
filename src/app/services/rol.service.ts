import { Injectable } from '@angular/core';
import { LocalstorageService } from '../localstorage.service';

export type Rol = 'bibliotecario' | 'usuario' | 'lector';

const ROL_POR_ID: Record<number, Rol> = {
  1: 'bibliotecario',
  2: 'usuario',
  3: 'lector',
};

export const PERMISOS_MODULOS: Record<string, Rol[]> = {
  gestor:          ['bibliotecario'],
  dashboard:       ['bibliotecario'],
  reservasAdmin:   ['bibliotecario'],
  busqueda:        ['bibliotecario', 'usuario'],
  panelUsuario:    ['usuario', 'lector'],
  misPrestamos:    ['usuario'],
  misReservas:     ['usuario'],
  apartarLibro:    ['usuario'],
  perfil:          ['usuario', 'lector'],
};

@Injectable({ providedIn: 'root' })
export class RolService {
  constructor(private ls: LocalstorageService) {}

  get usuario(): any | null {
    try {
      return JSON.parse(this.ls.getItem('userData') || 'null');
    } catch {
      return null;
    }
  }

  get rol(): Rol | null {
    const u = this.usuario;
    if (!u) return null;
    return (u.rol as Rol) ?? ROL_POR_ID[Number(u.idTipoUsr)] ?? null;
  }

  get haySesion(): boolean {
    return !!this.ls.getItem('accessToken') && !!this.usuario;
  }

  tiene(...roles: Rol[]): boolean {
    const rol = this.rol;
    return rol !== null && roles.includes(rol);
  }

  puedeVer(modulo: keyof typeof PERMISOS_MODULOS | string): boolean {
    return this.tiene(...(PERMISOS_MODULOS[modulo] ?? []));
  }

  static etiqueta(idTipoUsr: number | null | undefined): string {
    const rol = ROL_POR_ID[Number(idTipoUsr)];
    return rol ? rol.charAt(0).toUpperCase() + rol.slice(1) : '—';
  }
}
