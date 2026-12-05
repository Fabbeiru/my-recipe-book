import { AfterViewInit, Component, ElementRef, inject, input, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { RecipesService } from '../../../core/services/recipes';

/**
 * Campo de búsqueda global. Los resultados no salen en un desplegable sino
 * en la propia lista (/recipes?query=…), que se va filtrando mientras se
 * escribe. La búsqueda vive en la URL para que "atrás" y recargar funcionen;
 * la lista es quien la aplica al servicio (ver RecipeListComponent).
 */
@Component({
  selector: 'search-bar',
  standalone: true,
  templateUrl: './search-bar.html',
  styleUrl: './search-bar.scss'
})
export class SearchBarComponent implements AfterViewInit {
  private router = inject(Router);
  private recipesService = inject(RecipesService);

  /** En móvil el campo se abre al pulsar la lupa: entra ya con el foco. */
  readonly autofocus = input(false);

  readonly query = this.recipesService.searchQuery;
  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('field');

  ngAfterViewInit(): void {
    if (this.autofocus()) this.inputRef().nativeElement.focus();
  }

  onInput(value: string): void {
    this.recipesService.setSearchQuery(value);
    const onList = this.router.url.split(/[?#]/)[0] === '/recipes';

    if (onList) {
      // Cada tecla reemplaza la entrada del historial: "atrás" no deshace letra a letra
      this.router.navigate(['/recipes'], {
        queryParams: { query: value || null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    } else if (value) {
      // Desde una receta o desde las etiquetas, la primera letra lleva a la lista
      this.router.navigate(['/recipes'], { queryParams: { query: value } });
    }
  }

  clear(): void {
    this.onInput('');
    this.inputRef().nativeElement.focus();
  }

  /** Enter: en móvil esconde el teclado para ver los resultados. */
  submit(event: Event): void {
    event.preventDefault();
    this.inputRef().nativeElement.blur();
  }
}
