import { Component, inject, computed } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { RecipesService } from '../../core/services/recipes';

@Component({
  selector: 'tags-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './tags.html',
  styleUrl: './tags.scss'
})
export class TagsComponent {
  private router = inject(Router);
  private recipesService = inject(RecipesService);

  readonly tags = this.recipesService.allTagsWithCounts;

  readonly maxCount = computed(() =>
    this.tags().reduce((max, t) => Math.max(max, t.count), 1)
  );

  fontSizeFor(count: number): string {
    const ratio = count / this.maxCount();
    return `${13 + ratio * 11}px`;
  }

  onSelectTag(tag: string): void {
    this.recipesService.selectTagOnly(tag);
    this.router.navigate(['/recipes']);
  }

  goBack(): void {
    this.router.navigate(['/recipes']);
  }
}
