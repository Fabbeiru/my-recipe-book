import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { Location, ViewportScroller } from '@angular/common';
import { filter, map } from 'rxjs';
import { SearchBarComponent } from './shared/components/search-bar/search-bar';
import { ThemeService } from './core/services/theme';
import { RecipesService } from './core/services/recipes';

const COMPACT_QUERY = '(max-width: 639px)';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, SearchBarComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  private router = inject(Router);
  private location = inject(Location);
  private recipesService = inject(RecipesService);
  readonly themeService = inject(ThemeService);
  readonly currentYear = new Date().getFullYear();

  // Móvil o no: decide qué cabecera se pinta (no basta con CSS, porque en
  // móvil el buscador solo existe cuando está abierto)
  private readonly media = window.matchMedia(COMPACT_QUERY);
  readonly compact = signal(this.media.matches);

  private readonly path = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(e => e.urlAfterRedirects.split(/[?#]/)[0]),
    ),
    { initialValue: '/' }
  );
  /** Navegaciones dentro de la app: si hay alguna, "volver" usa el historial. */
  private inAppNavigations = 0;

  readonly isDetail = computed(() => /^\/recipes\/[^/]+$/.test(this.path()));
  private readonly searchRequested = signal(false);

  /** En móvil, el buscador ocupa la cabecera si se ha abierto o ya hay búsqueda. */
  readonly searchOpen = computed(() =>
    this.searchRequested() || (this.path() === '/recipes' && this.recipesService.searchQuery().length > 0)
  );

  constructor() {
    this.media.addEventListener?.('change', e => this.compact.set(e.matches));
    // Al bajar a un #fragmento, que no quede tapado por la cabecera fija
    inject(ViewportScroller).setOffset(() => [0, (document.querySelector('.topbar')?.getBoundingClientRect().height ?? 0) + 16]);
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(e => {
        this.inAppNavigations++;
        // Al salir de la lista (a una receta, a etiquetas) el buscador abierto se cierra
        if (e.urlAfterRedirects.split(/[?#]/)[0] !== '/recipes') {
          this.searchRequested.set(false);
        }
      });
  }

  openSearch(): void {
    this.searchRequested.set(true);
  }

  closeSearch(): void {
    this.searchRequested.set(false);
    if (this.recipesService.searchQuery()) {
      this.recipesService.setSearchQuery('');
      this.router.navigate(['/recipes'], { queryParams: { query: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }
  }

  /** "‹ Recetas": vuelve a la lista tal como estaba (filtros incluidos) si se llegó desde ella. */
  goBack(event: Event): void {
    if (this.inAppNavigations > 1) {
      event.preventDefault();
      this.location.back();
    }
  }
}
