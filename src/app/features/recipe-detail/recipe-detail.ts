import { Component, inject, computed, signal, effect } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { toSignal } from '@angular/core/rxjs-interop';
import { RecipesService } from '../../core/services/recipes';
import { CategoryBadgeComponent } from '../../shared/components/category-badge/category-badge';
import { TagBadgeComponent } from '../../shared/components/tag-badge/tag-badge';
import { MarkdownRendererComponent, MarkdownHeading } from '../../shared/components/markdown-renderer/markdown-renderer';
import { Recipe, RecipeCategory, TimePart, recipeTimeParts, totalTimeMinutes } from '../../shared/models/recipe';
import { SkeletonDetailComponent } from '../../shared/components/skeleton-detail/skeleton-detail';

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

  // Solo depende de si la lista de recetas sigue cargando. Antes también
  // comprobaba "recipe() === undefined", pero eso es indistinguible entre
  // "aún no ha llegado la lista" y "el id no existe" — con un id inválido
  // recipe() nunca deja de ser undefined y el skeleton se quedaba para
  // siempre, sin llegar nunca al estado de "Receta no encontrada".
  readonly isLoading = computed(() => this.recipesService.loading());

  readonly headings = signal<MarkdownHeading[]>([]);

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
