import { Component, HostListener, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, of, startWith, switchMap } from 'rxjs';
import { RecipesService } from '../../core/services/recipes';
import { MarkdownRendererComponent, MarkdownHeading } from '../../shared/components/markdown-renderer/markdown-renderer';
import { DetailSkeletonComponent } from '../../shared/components/detail-skeleton/detail-skeleton';
import { RecipePhotoComponent } from '../../shared/components/recipe-photo/recipe-photo';
import { RecipeCardComponent } from '../../shared/components/recipe-card/recipe-card';
import { EmptyPanComponent } from '../../shared/components/empty-pan/empty-pan';
import {
  IngredientLine, Recipe, categoryInfo, formatAmount, formatIngredient, minutesParts,
  recipeTimeParts, servingsLabel, totalTimeMinutes,
} from '../../shared/models/recipe';

/** Cantidades: mitad, la receta tal cual o el doble. */
const SCALES = [
  { label: 'Mitad', factor: 0.5 },
  { label: 'Receta', factor: 1 },
  { label: 'Doble', factor: 2 },
];

interface Stat {
  label: string;
  number: string;
  unit: string;
  total: boolean;
}

@Component({
  selector: 'recipe-detail',
  standalone: true,
  imports: [
    RouterLink, MarkdownRendererComponent, DetailSkeletonComponent, RecipePhotoComponent,
    RecipeCardComponent, EmptyPanComponent,
  ],
  templateUrl: './recipe-detail.html',
  styleUrl: './recipe-detail.scss'
})
export class RecipeDetailComponent {
  private route = inject(ActivatedRoute);
  private recipesService = inject(RecipesService);
  private titleService = inject(Title);

  readonly scales = SCALES;

  private readonly params = toSignal(this.route.paramMap);

  readonly recipe = computed(() => {
    const id = this.params()?.get('id');
    return id ? this.recipesService.getRecipeById(id) : undefined;
  });

  // Pasos y consejos de la receta abierta, que se piden aparte al cambiar de receta.
  // undefined mientras llegan, null si no se han podido descargar.
  readonly recipeContent = toSignal(
    toObservable(this.recipe).pipe(
      switchMap(recipe => recipe
        ? this.recipesService.getRecipeContent(recipe.id).pipe(
          catchError(() => of(null)),
          startWith(undefined),
        )
        : of(undefined)
      )
    )
  );

  // Cargando = aún no ha llegado el índice, o la receta existe pero no su
  // contenido. No se mira "recipe() === undefined" a secas: con un id que no
  // existe nunca dejaría de serlo y el esqueleto se quedaría para siempre.
  readonly isLoading = computed(() =>
    this.recipesService.loading() || (!!this.recipe() && this.recipeContent() === undefined)
  );

  constructor() {
    effect(() => {
      const recipe = this.recipe();
      if (recipe) this.titleService.setTitle(`${recipe.title} - my recipe book`);
      else if (!this.recipesService.loading()) this.titleService.setTitle('Receta no encontrada - my recipe book');
    });
  }

  readonly category = computed(() => {
    const recipe = this.recipe();
    return recipe ? categoryInfo(recipe.category) : null;
  });

  /** Preparación, cocción y reposo que tenga, y el total si hay más de un tramo. */
  readonly stats = computed<Stat[]>(() => {
    const recipe = this.recipe();
    if (!recipe) return [];
    const parts = recipeTimeParts(recipe);
    const stats = parts.map(p => ({ label: p.label, ...minutesParts(p.minutes), total: false }));
    if (parts.length > 1) stats.push({ label: 'Total', ...minutesParts(totalTimeMinutes(recipe)), total: true });
    return stats;
  });

  // Factor de las cantidades: vuelve a "Receta" cada vez que se cambia de receta
  readonly factor = linkedSignal(() => {
    this.recipe();
    return 1;
  });

  readonly servingsText = computed(() => {
    const recipe = this.recipe();
    if (!recipe) return '';
    const count = recipe.servings * this.factor();
    return `${formatAmount(count)} ${servingsLabel(recipe, count)}`;
  });

  readonly ingredientLines = computed<IngredientLine[]>(() =>
    this.recipe()?.ingredients.map(ing => formatIngredient(ing, this.factor())) ?? []
  );

  readonly relatedRecipes = computed(() =>
    (this.recipe()?.related ?? [])
      .map(id => this.recipesService.getRecipeById(id))
      .filter((r): r is Recipe => r !== undefined)
  );

  setFactor(factor: number): void {
    this.factor.set(factor);
  }

  sourceLabel(url: string): string {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  }

  // ── Barra "Ingredientes | Pasos" (móvil) ─────────────────
  private readonly headings = signal<MarkdownHeading[]>([]);
  readonly stepsId = computed(() => this.headings().find(h => /^pasos/.test(h.id))?.id ?? null);
  readonly activeSection = signal<'ingredientes' | 'pasos'>('ingredientes');

  onHeadingsChange(headings: MarkdownHeading[]): void {
    this.headings.set(headings);
  }

  @HostListener('window:scroll')
  onScroll(): void {
    const steps = this.stepsId() && document.getElementById(this.stepsId()!);
    if (!steps) return;
    // Pasa a "Pasos" cuando su título llega a la altura de la barra fija
    this.activeSection.set(steps.getBoundingClientRect().top < 160 ? 'pasos' : 'ingredientes');
  }

  goToSection(event: Event, id: string): void {
    event.preventDefault();
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  reload(): void {
    location.reload();
  }
}
