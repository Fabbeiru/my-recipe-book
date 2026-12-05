import { Component } from '@angular/core';

/** Forma de la portada mientras llega el índice: destacada + una fila. */
@Component({
  selector: 'list-skeleton',
  standalone: true,
  template: `
    <div class="page wrap" aria-busy="true">
      <span class="sr-only" role="status">Cargando recetas</span>
      <div class="featured" aria-hidden="true">
        <span class="sk photo"></span>
        <div class="body">
          <span class="sk" style="width: 120px; height: 14px"></span>
          <span class="sk title"></span>
          <span class="sk title short"></span>
          <span class="sk line"></span>
          <span class="sk line" style="width: 80%"></span>
          <span class="sk button"></span>
        </div>
      </div>
      <div class="row" aria-hidden="true">
        <span class="sk" style="width: 220px; height: 24px"></span>
        <div class="cards">
          @for (i of [1, 2, 3, 4]; track i) {
            <div class="card">
              <span class="sk square"></span>
              <span class="sk" style="width: 80%; height: 16px"></span>
              <span class="sk" style="width: 40%; height: 14px"></span>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: `
    .wrap { display: flex; flex-direction: column; gap: 36px; padding-block: 16px 48px; overflow: hidden; }
    .featured, .body, .row, .card { display: flex; flex-direction: column; }
    .featured { gap: 16px; }
    .body { gap: 12px; }
    .photo { width: 100%; aspect-ratio: 4 / 3; border-radius: 18px; }
    .title { width: 92%; height: 30px; }
    .title.short { width: 60%; }
    .line { width: 100%; height: 14px; }
    .button { width: 100%; height: 48px; border-radius: var(--radius-full); margin-top: 4px; }
    .row { gap: 14px; }
    .cards { display: grid; grid-auto-flow: column; grid-auto-columns: 156px; gap: 14px; }
    .card { gap: 8px; }
    .square { width: 100%; aspect-ratio: 1 / 1; border-radius: 14px; }
    @media (min-width: 640px) {
      .wrap { gap: 56px; padding-block: 40px 64px; }
      .button { width: 160px; }
      .cards { grid-auto-flow: row; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
    }
    @media (min-width: 1024px) {
      .featured { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 40px; align-items: center; }
      .photo { border-radius: var(--radius-xl); }
      .body { gap: 16px; }
      .title { height: 44px; }
      .cards { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    }
  `,
})
export class ListSkeletonComponent {}
