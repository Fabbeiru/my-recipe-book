import { Component, input } from '@angular/core';

/**
 * Foto de una receta, o un hueco de "Foto pendiente" si aún no tiene.
 * Ocupa todo su contenedor: el tamaño y la proporción los pone quien lo usa.
 */
@Component({
  selector: 'recipe-photo',
  standalone: true,
  template: `
    @if (src(); as src) {
      <img [src]="src" [alt]="alt()" [attr.loading]="eager() ? 'eager' : 'lazy'"
        [attr.fetchpriority]="eager() ? 'high' : null" decoding="async">
    } @else {
      <div class="photo-pending">Foto pendiente</div>
    }
  `,
  styles: `
    :host { display: block; overflow: hidden; background: var(--bg-secondary); }
    img, .photo-pending { width: 100%; height: 100%; }
    img { object-fit: cover; }
    .photo-pending { border-radius: inherit; }
  `,
})
export class RecipePhotoComponent {
  readonly src = input<string | undefined>();
  /** Vacío si la foto es decorativa (el título ya está al lado). */
  readonly alt = input('');
  /** Para la imagen principal de la vista (LCP): sin lazy y con prioridad. */
  readonly eager = input(false);
}
