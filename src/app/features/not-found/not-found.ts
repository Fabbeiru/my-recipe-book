import { Component, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { EmptyPanComponent } from '../../shared/components/empty-pan/empty-pan';

@Component({
  selector: 'not-found',
  standalone: true,
  imports: [RouterLink, EmptyPanComponent],
  templateUrl: './not-found.html',
  styleUrl: './not-found.scss'
})
export class NotFoundComponent {
  private titleService = inject(Title);

  constructor() {
    effect(() => this.titleService.setTitle('Página no encontrada - my recipe book'));
  }
}
