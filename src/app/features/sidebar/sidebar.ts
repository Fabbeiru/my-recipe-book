import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { RecipesService } from '../../core/services/recipes';
import { RecipeCategory } from '../../shared/models/recipe';

const CATEGORY_CONFIG: Record<RecipeCategory, { label: string; color: string }> = {
  desayuno: { label: 'Desayuno', color: '#854F0B' },
  entrante: { label: 'Entrante', color: '#0F6E56' },
  principal: { label: 'Plato principal', color: '#993C1D' },
  postre: { label: 'Postre', color: '#534AB7' },
  bebida: { label: 'Bebida', color: '#185FA5' },
  salsa: { label: 'Salsa', color: '#9A3412' },
};

@Component({
  selector: 'sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss'
})
export class SidebarComponent {
  private recipesService = inject(RecipesService);

  readonly selectedCategory = this.recipesService.selectedCategory;
  readonly selectedTags = this.recipesService.selectedTags;
  readonly selectedTotalTime = this.recipesService.selectedTotalTime;
  readonly allTags = this.recipesService.allTags;
  readonly allTotalTimeRanges = this.recipesService.allTotalTimeRanges;
  readonly countByCategory = this.recipesService.recipesCountByCategory;

  readonly totalRecipes = computed(() =>
    Object.values(this.countByCategory()).reduce((a, b) => a + b, 0)
  );

  readonly categories = Object.entries(CATEGORY_CONFIG) as [RecipeCategory, { label: string; color: string }][];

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
}
