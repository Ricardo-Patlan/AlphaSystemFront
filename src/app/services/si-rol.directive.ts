import { Directive, Input, TemplateRef, ViewContainerRef } from '@angular/core';
import { RolService } from './rol.service';

@Directive({
  selector: '[siRol]',
  standalone: true,
})
export class SiRolDirective {
  private visible = false;

  constructor(
    private tpl: TemplateRef<unknown>,
    private vcr: ViewContainerRef,
    private roles: RolService
  ) {}

  @Input() set siRol(modulo: string) {
    const puede = this.roles.puedeVer(modulo);

    if (puede && !this.visible) {
      this.vcr.createEmbeddedView(this.tpl);
      this.visible = true;
    } else if (!puede && this.visible) {
      this.vcr.clear();
      this.visible = false;
    }
  }
}
