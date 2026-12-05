import { Component, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { RecipesService } from '../../core/services/recipes';

@Component({
  selector: 'tags-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './tags.html',
  styleUrl: './tags.scss'
})
export class TagsComponent {
  private recipesService = inject(RecipesService);
  private titleService = inject(Title);

  readonly tags = this.recipesService.allTagsWithCounts;
  readonly loading = this.recipesService.loading;

  constructor() {
    effect(() => this.titleService.setTitle('Etiquetas - my recipe book'));
  }
}
