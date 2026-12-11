import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { RolService, Rol } from './services/rol.service';

export const authGuard: CanActivateFn = (route): boolean | UrlTree => {
  const roles = inject(RolService);
  const router = inject(Router);

  if (!roles.haySesion) {
    return router.parseUrl('/login');
  }

  const permitidos: Rol[] = route.data['roles'] || [];

  if (permitidos.length > 0 && !roles.tiene(...permitidos)) {
    console.warn(`Acceso denegado para el rol ${roles.rol}`);
    return router.parseUrl('/');
  }

  return true;
};
