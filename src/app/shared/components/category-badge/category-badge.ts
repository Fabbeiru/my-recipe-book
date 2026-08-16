import { Component, input, computed } from '@angular/core';
import { RecipeCategory } from '../../models/recipe';

const CATEGORY_STYLES: Record<RecipeCategory, { label: string }> = {
  desayuno: { label: 'Desayuno' },
  entrante: { label: 'Entrante' },
  principal: { label: 'Plato principal' },
  postre: { label: 'Postre' },
  bebida: { label: 'Bebida' },
  salsa: { label: 'Salsa' },
};

@Component({
  selector: 'category-badge',
  standalone: true,
  template: `
    <span class="category-badge" [attr.data-category]="category()">
      {{ styles().label }}
    </span>
  `,
  styles: [`
    .category-badge {
      font-size: 10px;
      padding: 2px 8px;
      border-radius: 999px;
      font-weight: 600;
      white-space: nowrap;
      letter-spacing: 0.02em;
    }
    .category-badge[data-category="desayuno"]  { background: #fef3c7; color: #78350f; }
    .category-badge[data-category="entrante"]  { background: #d1fae5; color: #064e3b; }
    .category-badge[data-category="principal"] { background: #ffe4e6; color: #881337; }
    .category-badge[data-category="postre"]    { background: #ede9fe; color: #4c1d95; }
    .category-badge[data-category="bebida"]    { background: #dbeafe; color: #1e3a8a; }
    .category-badge[data-category="salsa"]     { background: #ffedd5; color: #7c2d12; }

    :host-context(html.dark) .category-badge[data-category="desayuno"]  { background: #3d2a0a; color: #fcd34d; }
    :host-context(html.dark) .category-badge[data-category="entrante"] { background: #0d3d2e; color: #6ee7b7; }
    :host-context(html.dark) .category-badge[data-category="principal"] { background: #3d0d18; color: #fda4af; }
    :host-context(html.dark) .category-badge[data-category="postre"]   { background: #2e1f5e; color: #c4b5fd; }
    :host-context(html.dark) .category-badge[data-category="bebida"]   { background: #1e3a5f; color: #93c5fd; }
    :host-context(html.dark) .category-badge[data-category="salsa"]    { background: #3d2410; color: #fdba74; }
  `]
})
export class CategoryBadgeComponent {
  category = input.required<RecipeCategory>();
  styles = computed(() => CATEGORY_STYLES[this.category()]);
}
