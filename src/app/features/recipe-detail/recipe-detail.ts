import { Component, inject, computed, signal, effect, linkedSignal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, of, startWith, switchMap } from 'rxjs';
import { RecipesService } from '../../core/services/recipes';
import { CategoryBadgeComponent } from '../../shared/components/category-badge/category-badge';
import { TagBadgeComponent } from '../../shared/components/tag-badge/tag-badge';
import { MarkdownRendererComponent, MarkdownHeading } from '../../shared/components/markdown-renderer/markdown-renderer';
import {
  IngredientLine, Recipe, RecipeCategory, TimePart,
  formatIngredient, recipeTimeParts, servingsLabel, totalTimeMinutes,
} from '../../shared/models/recipe';
import { SkeletonDetailComponent } from '../../shared/components/skeleton-detail/skeleton-detail';

const MAX_SERVINGS = 99;

const CATEGORY_LABELS: Record<RecipeCategory, string> = {
  desayuno: 'Desayuno',
  entrante: 'Entrante',
  principal: 'Plato principal',
  postre: 'Postre',
  bebida: 'Bebida',
  salsa: 'Salsa',
};

@Component({
  selector: 'recipe-detail',
  standalone: true,
  imports: [CommonModule, CategoryBadgeComponent, TagBadgeComponent, MarkdownRendererComponent, SkeletonDetailComponent],
  templateUrl: './recipe-detail.html',
  styleUrl: './recipe-detail.scss'
})
export class RecipeDetailComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private recipesService = inject(RecipesService);
  private titleService = inject(Title);

  // Convertimos los params del router a signal para que sea reactivo
  private readonly params = toSignal(this.route.paramMap);

  readonly recipe = computed(() => {
    const id = this.params()?.get('id');
    return id ? this.recipesService.getRecipeById(id) : undefined;
  });

  // Título de la pestaña: "Nombre de la receta - MyRecipeBook".
  // Al depender de recipe() se reevalúa también cuando cambiamos de receta
  // sin salir del componente (p. ej. desde "Relacionadas").
  private readonly titleEffect = effect(() => {
    const recipe = this.recipe();
    if (recipe) this.titleService.setTitle(`${recipe.title} - MyRecipeBook`);
  });

  readonly relatedRecipes = computed(() => {
    const recipe = this.recipe();
    if (!recipe) return [];
    return recipe.related
      .map(id => this.recipesService.getRecipeById(id))
      .filter((r): r is Recipe => r !== undefined);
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
  // existe nunca dejaría de serlo y el skeleton se quedaría para siempre.
  readonly isLoading = computed(() =>
    this.recipesService.loading() || (!!this.recipe() && this.recipeContent() === undefined)
  );

  // Raciones elegidas: vuelven a las de la receta cada vez que se cambia de receta
  readonly servings = linkedSignal(() => this.recipe()?.servings ?? 1);
  readonly maxServings = MAX_SERVINGS;

  readonly ingredientLines = computed<IngredientLine[]>(() => {
    const recipe = this.recipe();
    if (!recipe) return [];
    const factor = this.servings() / recipe.servings;
    return recipe.ingredients.map(ing => formatIngredient(ing, factor));
  });

  readonly isScaled = computed(() => this.servings() !== this.recipe()?.servings);

  changeServings(delta: number): void {
    this.servings.update(n => Math.min(MAX_SERVINGS, Math.max(1, n + delta)));
  }

  resetServings(): void {
    this.servings.set(this.recipe()?.servings ?? 1);
  }

  servingsLabel(recipe: Recipe, count: number): string {
    return servingsLabel(recipe, count);
  }

  readonly headings = signal<MarkdownHeading[]>([]);

  // El índice lleva primero los ingredientes, que no salen del markdown
  readonly tocItems = computed<MarkdownHeading[]>(() => [
    { id: 'ingredientes', text: 'Ingredientes', level: 2 },
    ...this.headings(),
  ]);

  onHeadingsChange(headings: MarkdownHeading[]): void {
    this.headings.set(headings);
  }

  scrollToHeading(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  goBack(): void {
    this.router.navigate(['/recipes']);
  }

  goToRecipe(id: string): void {
    this.router.navigate(['/recipes', id]);
  }

  goToCategory(category: RecipeCategory): void {
    this.recipesService.setCategory(category);
    this.router.navigate(['/recipes']);
  }

  categoryLabel(category: RecipeCategory): string {
    return CATEGORY_LABELS[category];
  }

  timeParts(recipe: Recipe): TimePart[] {
    return recipeTimeParts(recipe);
  }

  totalTime(recipe: Recipe): number {
    return totalTimeMinutes(recipe);
  }
}
