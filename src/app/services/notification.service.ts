import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly _has$ = new BehaviorSubject<boolean>(false);

  readonly hayNotificaciones$: Observable<boolean> = this._has$.asObservable();

  setHayNotificaciones(value: boolean): void {
    this._has$.next(value);
  }

  get current(): boolean {
    return this._has$.value;
  }
}
