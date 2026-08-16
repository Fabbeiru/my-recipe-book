import { Component, inject, signal, computed, HostListener, ElementRef, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { RecipesService } from '../../../core/services/recipes';
import { Recipe } from '../../models/recipe';

@Component({
  selector: 'search-bar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './search-bar.html',
  styleUrl: './search-bar.scss'
})
export class SearchBarComponent implements OnInit {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private recipesService = inject(RecipesService);
  private el = inject(ElementRef);

  readonly query = signal('');
  readonly showDropdown = signal(false);

  readonly suggestions = computed(() => {
    const q = this.query().toLowerCase().trim();
    if (q.length < 3) return [];

    // Buscamos en TODAS las recetas, no en las filtradas
    return this.recipesService.allRecipes()
      .filter(r =>
        r.title.toLowerCase().includes(q) ||
        r.tags.some(t => t.toLowerCase().includes(q)) ||
        r.content.toLowerCase().includes(q)
      )
      .slice(0, 6);
  });

  ngOnInit(): void {
    // Leer query param inicial al cargar
    const query = this.route.snapshot.queryParamMap.get('query');
    if (query) {
      this.query.set(query);
      this.recipesService.setSearchQuery(query);
    }
  }

  onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.query.set(value);
    this.updateUrl(value);
    this.showDropdown.set(value.length >= 3);

    // Si borramos todo limpiamos también el servicio
    if (value.length === 0) {
      this.recipesService.setSearchQuery('');
    }
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') this.search();
    if (event.key === 'Escape') this.closeDropdown();
  }

  search(): void {
    const query = this.query().trim();
    this.recipesService.setSearchQuery(query);
    this.closeDropdown();
    this.router.navigate(['/recipes'], {
      queryParams: query ? { query } : {},
      queryParamsHandling: 'merge'
    });
  }

  focusInput(): void {
    this.el.nativeElement.querySelector('input')?.focus();
  }

  goToRecipe(recipe: Recipe): void {
    this.closeDropdown();
    this.query.set('');
    this.updateUrl('');
    this.router.navigate(['/recipes', recipe.id]);
  }

  clearSearch(): void {
    this.query.set('');
    this.updateUrl('');
    this.recipesService.setSearchQuery('');
    this.closeDropdown();
  }

  closeDropdown(): void {
    this.showDropdown.set(false);
  }

  private updateUrl(value: string): void {
    const isRecipesRoute = this.router.url.startsWith('/recipes') &&
      !this.router.url.includes('/recipes/');
    if (!isRecipesRoute) return;

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: value.length > 0 ? { query: value } : {},
      queryParamsHandling: 'replace', // replace en lugar de merge para limpiar bien
      replaceUrl: true
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.el.nativeElement.contains(event.target)) {
      this.closeDropdown();
    }
  }
}
