import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router, NavigationEnd } from '@angular/router';
import { Observable, filter, shareReplay } from 'rxjs';
import { Recipe, RecipeCategory, normalizeText, recipeMatches, totalTimeMinutes } from '../../shared/models/recipe';

const TOTAL_TIME_RANGES = [
  { value: '0-15', label: 'Hasta 15 min', max: 15 },
  { value: '15-30', label: '15-30 min', max: 30 },
  { value: '30-60', label: '30-60 min', max: 60 },
  { value: '60+', label: 'Más de 1 hora', max: Infinity },
];

function totalTimeRangeFor(recipe: Recipe): string {
  const minutes = totalTimeMinutes(recipe);
  return TOTAL_TIME_RANGES.find(r => minutes <= r.max)!.value;
}

@Injectable({
  providedIn: 'root'
})
export class RecipesService {
  private readonly _recipes = signal<Recipe[]>([]);
  private readonly _selectedCategory = signal<RecipeCategory | null>(null);
  private readonly _selectedTags = signal<string[]>([]);
  private readonly _selectedTotalTime = signal<string | null>(null);
  private readonly _searchQuery = signal<string>('');
  private readonly _loading = signal(false);

  readonly loading = this._loading.asReadonly();
  readonly allRecipes = this._recipes.asReadonly();
  readonly selectedCategory = this._selectedCategory.asReadonly();
  readonly selectedTags = this._selectedTags.asReadonly();
  readonly selectedTotalTime = this._selectedTotalTime.asReadonly();
  readonly searchQuery = this._searchQuery.asReadonly();

  readonly filteredRecipes = computed(() => {
    let recipes = this._recipes();

    const category = this._selectedCategory();
    if (category) {
      recipes = recipes.filter(r => r.category === category);
    }

    const tags = this._selectedTags();
    if (tags.length > 0) {
      recipes = recipes.filter(r => tags.every(t => r.tags.includes(t)));
    }

    const totalTime = this._selectedTotalTime();
    if (totalTime) {
      recipes = recipes.filter(r => totalTimeRangeFor(r) === totalTime);
    }

    const query = normalizeText(this._searchQuery());
    if (query) {
      recipes = recipes.filter(r => recipeMatches(r, query));
    }

    return recipes;
  });

  /** Rangos de tiempo total presentes en las recetas. */
  readonly allTotalTimeRanges = computed(() => {
    const present = new Set(this._recipes().map(r => totalTimeRangeFor(r)));
    return TOTAL_TIME_RANGES.filter(r => present.has(r.value));
  });

  readonly allTags = computed(() => {
    // Los tags se calculan sobre las recetas ya filtradas por categoría
    // pero SIN tener en cuenta los tags seleccionados
    // así siempre ves todos los tags disponibles para la categoría actual
    let recipes = this._recipes();

    const category = this._selectedCategory();
    if (category) {
      recipes = recipes.filter(r => r.category === category);
    }

    const query = normalizeText(this._searchQuery());
    if (query) {
      recipes = recipes.filter(r => recipeMatches(r, query));
    }

    const tags = recipes.flatMap(r => r.tags);
    return [...new Set(tags)].sort();
  });

  readonly allTagsWithCounts = computed(() => {
    const counts: Record<string, number> = {};
    for (const recipe of this._recipes()) {
      for (const tag of recipe.tags) counts[tag] = (counts[tag] ?? 0) + 1;
    }
    return Object.entries(counts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  });

  readonly recipesCountByCategory = computed(() => {
    const counts: Record<string, number> = {};
    for (const recipe of this._recipes()) {
      counts[recipe.category] = (counts[recipe.category] ?? 0) + 1;
    }
    return counts;
  });

  private http = inject(HttpClient);
  private router = inject(Router);

  constructor() {
    this.loadRecipes();
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe((e: NavigationEnd) => {
        // Si navegamos al detalle de una receta limpiamos la búsqueda
        // pero mantenemos categoría y tags para que al volver el filtro siga activo
        if (e.url.includes('/recipes/')) {
          this._searchQuery.set('');
        }
      });
  }

  getRecipeById(id: string): Recipe | undefined {
    return this._recipes().find(r => r.id === id);
  }

  // Contenido ya pedido, por id: volver a una receta no lo descarga otra vez
  private readonly contentCache = new Map<string, Observable<string>>();

  /** Pasos y consejos de la receta (markdown, sin el frontmatter). */
  getRecipeContent(id: string): Observable<string> {
    let content$ = this.contentCache.get(id);
    if (!content$) {
      content$ = this.http.get(`assets/data/recipes/${id}.md`, { responseType: 'text' }).pipe(shareReplay(1));
      this.contentCache.set(id, content$);
      // Si falla no se queda en caché, para reintentar al volver a la receta
      content$.subscribe({ error: () => this.contentCache.delete(id) });
    }
    return content$;
  }

  setCategory(category: RecipeCategory | null): void {
    this._selectedCategory.set(category);
    this._selectedTags.set([]);
  }

  toggleCategory(category: RecipeCategory): void {
    this.setCategory(this._selectedCategory() === category ? null : category);
  }

  selectTagOnly(tag: string): void {
    this._selectedCategory.set(null);
    this._selectedTags.set([tag]);
  }

  toggleTag(tag: string): void {
    const current = this._selectedTags();
    const updated = current.includes(tag)
      ? current.filter(t => t !== tag)
      : [...current, tag];
    this._selectedTags.set(updated);
  }

  setTotalTime(range: string | null): void {
    this._selectedTotalTime.set(range);
  }

  toggleTotalTime(range: string): void {
    this.setTotalTime(this._selectedTotalTime() === range ? null : range);
  }

  setSearchQuery(query: string): void {
    this._searchQuery.set(query);
  }

  clearFilters(): void {
    this._selectedCategory.set(null);
    this._selectedTags.set([]);
    this._selectedTotalTime.set(null);
    this._searchQuery.set('');
  }

  private loadRecipes(): void {
    this._loading.set(true);
    this.http.get<{ recipes: Recipe[] }>('assets/data/index.json').subscribe({
      next: (data) => {
        this._recipes.set(data.recipes);
        this._loading.set(false);
      },
      error: (err) => {
        console.error('Error cargando recetas:', err);
        this._loading.set(false);
      }
    });
  }
}
