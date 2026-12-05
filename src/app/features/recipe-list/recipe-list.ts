import { Component, computed, effect, inject, untracked } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { NgTemplateOutlet } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { RecipesService, TIME_LIMITS } from '../../core/services/recipes';
import { RecipeCardComponent } from '../../shared/components/recipe-card/recipe-card';
import { RecipePhotoComponent } from '../../shared/components/recipe-photo/recipe-photo';
import { EmptyPanComponent } from '../../shared/components/empty-pan/empty-pan';
import { ListSkeletonComponent } from '../../shared/components/list-skeleton/list-skeleton';
import {
  CATEGORIES, Recipe, RecipeCategory, TextPart, categoryInfo, formatMinutes, highlightParts,
  ingredientPhrase, matchingIngredient, servingsLabel, totalTimeMinutes,
} from '../../shared/models/recipe';

/** Lo que pinta la vista según el estado de los filtros. */
type ListMode = 'home' | 'filtered' | 'search';

/** Cuántas tarjetas lleva cada fila de la portada (4 columnas en escritorio). */
const ROW_SIZE = 4;

interface SearchResult {
  recipe: Recipe;
  title: TextPart[];
  /** "Lleva 60 g de copos de avena", con la coincidencia marcada; o el resumen. */
  match: { lead: string; parts: TextPart[] };
  meta: string;
}

@Component({
  selector: 'recipe-list',
  standalone: true,
  imports: [RouterLink, NgTemplateOutlet, RecipeCardComponent, RecipePhotoComponent, EmptyPanComponent, ListSkeletonComponent],
  templateUrl: './recipe-list.html',
  styleUrl: './recipe-list.scss'
})
export class RecipeListComponent {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private recipesService = inject(RecipesService);
  private titleService = inject(Title);

  readonly categories = CATEGORIES;
  readonly timeLimits = TIME_LIMITS;
  readonly rowSize = ROW_SIZE;

  readonly loading = this.recipesService.loading;
  readonly loadError = this.recipesService.loadError;
  readonly recipes = this.recipesService.filteredRecipes;
  readonly allRecipes = this.recipesService.allRecipes;
  readonly featured = this.recipesService.featured;
  readonly collections = this.recipesService.homeCollections;
  readonly selectedCategory = this.recipesService.selectedCategory;
  readonly selectedTags = this.recipesService.selectedTags;
  readonly maxTime = this.recipesService.maxTime;
  readonly collection = this.recipesService.selectedCollection;
  readonly query = this.recipesService.searchQuery;
  readonly countsByCategory = this.recipesService.countsByCategory;
  readonly hasFilters = this.recipesService.hasFilters;

  // El estado de la lista vive en la URL (?categoria, ?coleccion, ?tag,
  // ?tiempo, ?query): así "atrás", recargar y compartir el enlace funcionan,
  // y las pestañas y colecciones pueden ser enlaces de verdad.
  private readonly params = toSignal(this.route.queryParamMap);

  constructor() {
    effect(() => {
      const p = this.params();
      if (!p) return;
      untracked(() => {
        const category = p.get('categoria') as RecipeCategory | null;
        this.recipesService.setCategory(CATEGORIES.some(c => c.key === category) ? category : null);
        this.recipesService.setCollection(p.get('coleccion'));
        this.recipesService.setTags(p.getAll('tag'));
        const time = Number(p.get('tiempo'));
        this.recipesService.setMaxTime(TIME_LIMITS.some(t => t.max === time) ? time : null);
        this.recipesService.setSearchQuery(p.get('query') ?? '');
      });
    });

    effect(() => this.titleService.setTitle(this.pageTitle()));
  }

  readonly mode = computed<ListMode>(() =>
    this.query().trim() ? 'search' : this.hasFilters() ? 'filtered' : 'home'
  );

  /** Cabecera de la lista filtrada: la categoría, la colección o el tag. */
  readonly heading = computed(() => {
    const collection = this.collection();
    if (collection) return collection.title;
    const category = this.selectedCategory();
    if (category) return categoryInfo(category).plural;
    const tags = this.selectedTags();
    if (tags.length) return tags.map(t => `#${t}`).join(' ');
    const max = this.maxTime();
    if (max) return TIME_LIMITS.find(t => t.max === max)!.label;
    return 'Recetas';
  });

  private readonly pageTitle = computed(() => {
    const suffix = 'my recipe book';
    switch (this.mode()) {
      case 'search': return `«${this.query().trim()}» - ${suffix}`;
      case 'filtered': return `${this.heading()} - ${suffix}`;
      default: return suffix;
    }
  });

  readonly countLabel = computed(() => {
    const n = this.recipes().length;
    return `${n} ${n === 1 ? 'receta' : 'recetas'}`;
  });

  /** Pestaña activa: la categoría elegida, o "Todas" en la portada. */
  isTabActive(key: RecipeCategory | null): boolean {
    if (key === null) return this.mode() === 'home';
    return this.selectedCategory() === key && this.mode() !== 'search';
  }

  /** Categorías con resultados (y la elegida aunque no tenga): chips de la búsqueda. */
  readonly searchCategories = computed(() =>
    CATEGORIES
      .map(c => ({ ...c, count: this.countsByCategory()[c.key] ?? 0 }))
      .filter(c => c.count > 0 || c.key === this.selectedCategory())
  );

  readonly totalMatches = computed(() =>
    Object.values(this.countsByCategory()).reduce((a, b) => a + (b ?? 0), 0)
  );

  readonly searchResults = computed<SearchResult[]>(() => {
    const q = this.recipesService.normalizedQuery();
    return this.recipes().map(recipe => {
      const ingredient = matchingIngredient(recipe, q);
      return {
        recipe,
        title: highlightParts(recipe.title, q),
        match: ingredient
          ? { lead: 'Lleva ', parts: highlightParts(ingredientPhrase(ingredient), q) }
          : { lead: '', parts: highlightParts(recipe.summary, q) },
        meta: `${formatMinutes(totalTimeMinutes(recipe))} · ${recipe.servings} ${servingsLabel(recipe, recipe.servings)}`,
      };
    });
  });

  /** Por qué no sale nada además de la búsqueda: lo que sigue filtrando. */
  readonly activeFilterNames = computed(() => {
    const names: string[] = [];
    const category = this.selectedCategory();
    if (category) names.push(categoryInfo(category).plural);
    if (this.collection()) names.push(this.collection()!.title);
    names.push(...this.selectedTags().map(t => `#${t}`));
    const max = this.maxTime();
    if (max) names.push(TIME_LIMITS.find(t => t.max === max)!.label);
    return names;
  });

  // ── Acciones (todas cambian la URL; el efecto de arriba aplica el estado) ──

  setSearchCategory(key: RecipeCategory | null): void {
    this.mergeParams({ categoria: key });
  }

  toggleTime(max: number): void {
    this.mergeParams({ tiempo: this.maxTime() === max ? null : max });
  }

  removeTag(tag: string): void {
    this.mergeParams({ tag: this.selectedTags().filter(t => t !== tag) });
  }

  clearFilters(): void {
    const query = this.query().trim();
    this.router.navigate(['/recipes'], { queryParams: query ? { query } : {} });
  }

  retry(): void {
    this.recipesService.reload();
  }

  categoryLabel(key: RecipeCategory): string {
    return categoryInfo(key).label;
  }

  timeLabel(recipe: Recipe): string {
    return formatMinutes(totalTimeMinutes(recipe));
  }

  servingsText(recipe: Recipe): string {
    return `${recipe.servings} ${servingsLabel(recipe, recipe.servings)}`;
  }

  private mergeParams(params: Record<string, unknown>): void {
    this.router.navigate(['/recipes'], { queryParams: params, queryParamsHandling: 'merge' });
  }
}
