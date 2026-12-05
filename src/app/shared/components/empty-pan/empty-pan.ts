import { Component, input } from '@angular/core';

/** Sartén vacía con cara de pena: sin resultados, receta que no existe, 404. */
@Component({
  selector: 'empty-pan',
  standalone: true,
  template: `
    <svg [attr.width]="size()" [attr.height]="size() * 0.8" viewBox="0 0 200 160" fill="none"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path class="steam" d="M70 38c-6-8 6-14 0-22M96 32c-6-8 6-14 0-22M122 38c-6-8 6-14 0-22" stroke-width="4"/>
      <ellipse class="pan" cx="96" cy="98" rx="70" ry="34"/>
      <ellipse class="pan-inside" cx="96" cy="92" rx="58" ry="24"/>
      <path class="handle" d="M160 86l34-12" stroke-width="12"/>
      <circle class="face" cx="80" cy="90" r="5"/>
      <circle class="face" cx="112" cy="90" r="5"/>
      <path class="mouth" d="M84 106c8-6 16-6 24 0" stroke-width="4"/>
    </svg>
  `,
  styles: `
    :host { display: block; --pan: #1c1917; --pan-inside: #44403c; }
    :host-context(html.dark) { --pan: #57534e; --pan-inside: #78716c; }
    svg { display: block; max-width: 100%; height: auto; }
    .steam { stroke: var(--text-secondary); opacity: .6; }
    .pan { fill: var(--pan); }
    .pan-inside { fill: var(--pan-inside); }
    .handle { stroke: var(--pan); }
    .face { fill: #fff; }
    .mouth { stroke: #fff; }
  `,
})
export class EmptyPanComponent {
  readonly size = input(200);
}
