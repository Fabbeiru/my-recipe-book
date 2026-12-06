import { Component, computed, effect, inject, untracked } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { Location, NgTemplateOutlet } from '@angular/common';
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
  private location = inject(Location);
  private titleService = inject(Title);

  readonly categories = CATEGORIES;
  readonly timeLimits = TIME_LIMITS;
  readonly rowSize = ROW_SIZE;

  readonly loading = this.recipesService.loading;
  readonly loadError = this.recipesService.loadError;
  readonly recipes = this.recipesService.filteredRecipes;
  readonly allRecipes = this.recipesService.allRecipes;
  readonly featured = this.recipesService.featured;
  readonly rows = this.recipesService.categoryRows;
  readonly selectedCategory = this.recipesService.selectedCategory;
  readonly selectedTags = this.recipesService.selectedTags;
  readonly maxTime = this.recipesService.maxTime;
  readonly query = this.recipesService.searchQuery;
  readonly countsByCategory = this.recipesService.countsByCategory;
  readonly hasFilters = this.recipesService.hasFilters;

  // El estado de la lista vive en la URL (?categoria, ?tag, ?tiempo, ?query):
  // así "atrás", recargar y compartir el enlace funcionan.
  private readonly params = toSignal(this.route.queryParamMap);

  constructor() {
    effect(() => {
      const p = this.params();
      if (!p) return;
      untracked(() => {
        const category = p.get('categoria') as RecipeCategory | null;
        this.recipesService.setCategory(CATEGORIES.some(c => c.key === category) ? category : null);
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

  /** Cabecera de la lista filtrada: la categoría, el tag o el tiempo. */
  readonly heading = computed(() => {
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

  /** Pestaña activa: la categoría de la lista abierta, o "Todas" en la portada. */
  isTabActive(key: RecipeCategory | null): boolean {
    if (key === null) return this.mode() === 'home';
    return this.mode() === 'filtered' && this.selectedCategory() === key;
  }

  /** Pestañas: solo las categorías que tienen recetas (las mismas filas de la portada). */
  readonly tabs = computed(() => this.rows().map(row => row.category));

  rowId(key: RecipeCategory): string {
    return `cat-${key}`;
  }

  /** href real de cada pestaña (sirve para abrirla en otra pestaña del navegador). */
  tabHref(key: RecipeCategory): string {
    return this.location.prepareExternalUrl(`/recipes#${this.rowId(key)}`);
  }

  /**
   * Las pestañas de categoría bajan a su fila de la portada; la lista entera
   * está en "Ver las N". Desde otra vista se vuelve a la portada y el router
   * baja a la fila (anchorScrolling en app.config.ts).
   */
  goToCategory(event: MouseEvent, key: RecipeCategory): void {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const id = this.rowId(key);
    if (this.mode() === 'home') {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    } else {
      this.router.navigate(['/recipes'], { fragment: id });
    }
  }

  /** "Todas" estando ya en la portada: vuelve arriba. */
  goHome(): void {
    if (this.mode() !== 'home') return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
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
