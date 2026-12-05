import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RecipePhotoComponent } from '../recipe-photo/recipe-photo';
import { Recipe, categoryInfo, formatMinutes, totalTimeMinutes } from '../../models/recipe';

/** Tarjeta cuadrada de receta: foto, título y tiempo (y categoría si se pide). */
@Component({
  selector: 'recipe-card',
  standalone: true,
  imports: [RouterLink, RecipePhotoComponent],
  template: `
    <a class="card" [routerLink]="['/recipes', recipe().id]">
      <recipe-photo class="card-photo" [src]="recipe().image" />
      <span class="card-title">{{ recipe().title }}</span>
      <span class="card-meta tabular">{{ meta() }}</span>
    </a>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .card {
      display: flex; flex-direction: column; gap: 8px;
      color: var(--text-primary); text-decoration: none; border-radius: var(--radius-lg);
    }
    .card-photo {
      aspect-ratio: 1 / 1; border-radius: 14px;
      transition: transform .2s var(--ease-standard);
    }
    .card-title { font-size: 1rem; font-weight: 800; line-height: 1.2; }
    .card-meta { font-size: .875rem; color: var(--text-secondary); }
    @media (hover: hover) {
      .card:hover { color: var(--text-primary); }
      .card:hover .card-photo { transform: scale(1.02); }
      .card:hover .card-title { text-decoration: underline; text-underline-offset: 3px; }
    }
    @media (min-width: 640px) {
      .card { gap: 10px; }
      .card-photo { border-radius: var(--radius-lg); }
      .card-title { font-size: 1.125rem; }
    }
  `,
})
export class RecipeCardComponent {
  readonly recipe = input.required<Recipe>();
  /** Añade la categoría delante del tiempo (listas mezcladas). */
  readonly showCategory = input(false);

  readonly meta = computed(() => {
    const time = formatMinutes(totalTimeMinutes(this.recipe()));
    return this.showCategory() ? `${categoryInfo(this.recipe().category).label} · ${time}` : time;
  });
}
