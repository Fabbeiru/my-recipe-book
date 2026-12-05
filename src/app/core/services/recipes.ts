import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router, NavigationEnd } from '@angular/router';
import { Observable, filter, shareReplay } from 'rxjs';
import { Recipe, RecipeCategory, normalizeText, recipeMatches, totalTimeMinutes } from '../../shared/models/recipe';

/** Límites de tiempo total: acumulativos ("hasta 30" incluye las de 15). */
export const TIME_LIMITS = [
  { max: 15, label: 'Hasta 15 min' },
  { max: 30, label: 'Hasta 30 min' },
  { max: 60, label: 'Hasta 1 hora' },
];

export interface Collection {
  id: string;
  title: string;
  matches: (r: Recipe) => boolean;
}

/**
 * Filas temáticas de la portada. Solo se enseñan las que tienen al menos
 * MIN_COLLECTION_SIZE recetas, así que al crecer el recetario aparecen solas.
 */
export const COLLECTIONS: Collection[] = [
  { id: 'rapidas', title: 'Listas en menos de 30 minutos', matches: r => totalTimeMinutes(r) <= 30 },
  { id: 'chocolate', title: 'Con chocolate', matches: r => r.tags.includes('chocolate') },
  { id: 'saludables', title: 'Para cuidarse', matches: r => r.tags.includes('saludable') },
  { id: 'dulces', title: 'Para los golosos', matches: r => r.tags.includes('dulce') },
];
const MIN_COLLECTION_SIZE = 2;
const MAX_HOME_COLLECTIONS = 3;

@Injectable({
  providedIn: 'root'
})
export class RecipesService {
  private readonly _recipes = signal<Recipe[]>([]);
  private readonly _selectedCategory = signal<RecipeCategory | null>(null);
  private readonly _selectedTags = signal<string[]>([]);
  private readonly _maxTime = signal<number | null>(null);
  private readonly _collectionId = signal<string | null>(null);
  private readonly _searchQuery = signal<string>('');
  private readonly _loading = signal(true);
  private readonly _loadError = signal(false);

  readonly loading = this._loading.asReadonly();
  readonly loadError = this._loadError.asReadonly();
  readonly allRecipes = this._recipes.asReadonly();
  readonly selectedCategory = this._selectedCategory.asReadonly();
  readonly selectedTags = this._selectedTags.asReadonly();
  readonly maxTime = this._maxTime.asReadonly();
  readonly searchQuery = this._searchQuery.asReadonly();

  readonly selectedCollection = computed(() =>
    COLLECTIONS.find(c => c.id === this._collectionId()) ?? null
  );

  /** Búsqueda normalizada (minúsculas, sin tildes): lo que se compara. */
  readonly normalizedQuery = computed(() => normalizeText(this._searchQuery()));

  /** Hay algo que acota la lista: la portada cede el sitio a una lista. */
  readonly hasFilters = computed(() =>
    !!this._selectedCategory() || this._selectedTags().length > 0 || !!this._maxTime() || !!this._collectionId()
  );

  // Recetas que pasan la búsqueda, el tiempo, los tags y la colección,
  // sin mirar la categoría: sobre ellas se cuentan los chips de categoría.
  private readonly matchingIgnoringCategory = computed(() => {
    const query = this.normalizedQuery();
    const tags = this._selectedTags();
    const maxTime = this._maxTime();
    const collection = this.selectedCollection();
    return this._recipes().filter(r =>
      recipeMatches(r, query) &&
      tags.every(t => r.tags.includes(t)) &&
      (!maxTime || totalTimeMinutes(r) <= maxTime) &&
      (!collection || collection.matches(r))
    );
  });

  readonly filteredRecipes = computed(() => {
    const category = this._selectedCategory();
    const recipes = this.matchingIgnoringCategory();
    return category ? recipes.filter(r => r.category === category) : recipes;
  });

  /** Cuántas de las recetas que pasan los demás filtros hay en cada categoría. */
  readonly countsByCategory = computed(() => {
    const counts: Partial<Record<RecipeCategory, number>> = {};
    for (const r of this.matchingIgnoringCategory()) counts[r.category] = (counts[r.category] ?? 0) + 1;
    return counts;
  });

  /** La receta más reciente: la portada la destaca. */
  readonly featured = computed(() => this._recipes()[0] ?? null);

  /** Colecciones con recetas suficientes, cada una con las suyas. */
  readonly homeCollections = computed(() =>
    COLLECTIONS
      .map(c => ({ collection: c, recipes: this._recipes().filter(c.matches) }))
      .filter(c => c.recipes.length >= MIN_COLLECTION_SIZE)
      .slice(0, MAX_HOME_COLLECTIONS)
  );

  readonly allTagsWithCounts = computed(() => {
    const counts: Record<string, number> = {};
    for (const recipe of this._recipes()) {
      for (const tag of recipe.tags) counts[tag] = (counts[tag] ?? 0) + 1;
    }
    return Object.entries(counts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  });

  private http = inject(HttpClient);
  private router = inject(Router);

  constructor() {
    this.loadRecipes();
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe((e: NavigationEnd) => {
        // Al abrir una receta se limpia la búsqueda, pero se mantienen los
        // filtros para que al volver la lista siga como estaba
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
  }

  /** Abre la lista de un tag, sin ningún otro filtro. */
  selectTagOnly(tag: string): void {
    this.clearFilters();
    this._selectedTags.set([tag]);
  }

  setTags(tags: string[]): void {
    this._selectedTags.set(tags);
  }

  removeTag(tag: string): void {
    this._selectedTags.update(tags => tags.filter(t => t !== tag));
  }

  setMaxTime(max: number | null): void {
    this._maxTime.set(max);
  }

  toggleMaxTime(max: number): void {
    this._maxTime.update(current => current === max ? null : max);
  }

  setCollection(id: string | null): void {
    this._collectionId.set(COLLECTIONS.some(c => c.id === id) ? id : null);
  }

  setSearchQuery(query: string): void {
    this._searchQuery.set(query);
  }

  /** Quita los filtros, pero no la búsqueda. */
  clearFilters(): void {
    this._selectedCategory.set(null);
    this._selectedTags.set([]);
    this._maxTime.set(null);
    this._collectionId.set(null);
  }

  reload(): void {
    this.loadRecipes();
  }

  private loadRecipes(): void {
    this._loading.set(true);
    this._loadError.set(false);
    this.http.get<{ recipes: Recipe[] }>('assets/data/index.json').subscribe({
      next: (data) => {
        this._recipes.set(data.recipes);
        this._loading.set(false);
      },
      error: (err) => {
        console.error('Error cargando recetas:', err);
        this._loadError.set(true);
        this._loading.set(false);
      }
    });
  }
}
