import { Component, inject, computed, OnInit, HostListener, signal } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { RecipesService } from '../../core/services/recipes';
import { CategoryBadgeComponent } from '../../shared/components/category-badge/category-badge';
import { TagBadgeComponent } from '../../shared/components/tag-badge/tag-badge';
import { SidebarComponent } from '../sidebar/sidebar';
import { Recipe, RecipeCategory, totalTimeMinutes } from '../../shared/models/recipe';
import { SkeletonCardComponent } from '../../shared/components/skeleton-card/skeleton-card';

const RECIPE_CATEGORIES = [
  { key: 'desayuno' as RecipeCategory, label: 'Desayuno', color: '#854F0B' },
  { key: 'entrante' as RecipeCategory, label: 'Entrante', color: '#0F6E56' },
  { key: 'principal' as RecipeCategory, label: 'Plato principal', color: '#993C1D' },
  { key: 'postre' as RecipeCategory, label: 'Postre', color: '#534AB7' },
  { key: 'bebida' as RecipeCategory, label: 'Bebida', color: '#185FA5' },
  { key: 'salsa' as RecipeCategory, label: 'Salsa', color: '#9A3412' },
];

@Component({
  selector: 'recipe-list',
  standalone: true,
  imports: [CommonModule, CategoryBadgeComponent, TagBadgeComponent, SidebarComponent, SkeletonCardComponent],
  templateUrl: './recipe-list.html',
  styleUrl: './recipe-list.scss'
})
export class RecipeListComponent implements OnInit {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private recipesService = inject(RecipesService);
  private titleService = inject(Title);

  readonly recipes = this.recipesService.filteredRecipes;
  readonly selectedCategory = this.recipesService.selectedCategory;
  readonly selectedTags = this.recipesService.selectedTags;
  readonly selectedTotalTime = this.recipesService.selectedTotalTime;
  readonly allTags = this.recipesService.allTags;
  readonly allTotalTimeRanges = this.recipesService.allTotalTimeRanges;
  readonly countByCategory = this.recipesService.recipesCountByCategory;
  readonly loading = this.recipesService.loading;
  readonly recipeCategories = RECIPE_CATEGORIES;
  readonly filtersSheetOpen = signal(false);

  readonly breadcrumbCategory = computed(() => {
    const category = this.selectedCategory();
    return category ? RECIPE_CATEGORIES.find(c => c.key === category)?.label ?? null : null;
  });

  readonly activeFilterCount = computed(() =>
    (this.selectedCategory() ? 1 : 0) + this.selectedTags().length + (this.selectedTotalTime() ? 1 : 0)
  );

  ngOnInit(): void {
    this.titleService.setTitle('MyRecipeBook');
    const q = this.route.snapshot.queryParamMap.get('query');
    if (q) this.recipesService.setSearchQuery(q);
  }

  onSelectCategory(category: RecipeCategory | null): void {
    if (category === null) {
      this.recipesService.setCategory(null);
    } else {
      this.recipesService.toggleCategory(category);
    }
  }

  onToggleTag(tag: string): void {
    this.recipesService.toggleTag(tag);
  }

  onToggleTotalTime(range: string): void {
    this.recipesService.toggleTotalTime(range);
  }

  totalTime(recipe: Recipe): number {
    return totalTimeMinutes(recipe);
  }

  onRecipeClick(recipe: Recipe): void {
    this.router.navigate(['/recipes', recipe.id]);
  }

  openFiltersSheet(): void {
    this.filtersSheetOpen.set(true);
  }

  closeFiltersSheet(): void {
    this.filtersSheetOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeFiltersSheet();
  }

  onClearFilters(): void {
    this.recipesService.setCategory(null);
    this.recipesService.setTotalTime(null);
  }

  getPreview(content: string): string {
    return content
      .replace(/#{1,6}\s/g, '')
      .replace(/\*\*/g, '')
      .replace(/`{1,3}[^`]*`{1,3}/g, '')
      .replace(/\n/g, ' ')
      .trim()
      .slice(0, 100) + '...';
  }
}
