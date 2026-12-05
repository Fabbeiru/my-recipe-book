import { Component } from '@angular/core';

/** Forma del detalle mientras llega la receta: foto, título, tiempos, ingredientes y pasos. */
@Component({
  selector: 'detail-skeleton',
  standalone: true,
  template: `
    <div class="wrap" aria-busy="true">
      <span class="sr-only" role="status">Cargando receta</span>
      <div class="hero" aria-hidden="true">
        <span class="sk photo"></span>
        <div class="intro">
          <span class="sk" style="width: 90px; height: 14px"></span>
          <span class="sk title"></span>
          <span class="sk title short"></span>
          <span class="sk line"></span>
          <span class="sk line" style="width: 80%"></span>
          <div class="stats">
            @for (i of [1, 2, 3, 4]; track i) { <span class="sk stat"></span> }
          </div>
        </div>
      </div>
      <div class="body" aria-hidden="true">
        <div class="col">
          <span class="sk" style="width: 180px; height: 28px"></span>
          <span class="sk" style="width: 100%; height: 46px; border-radius: var(--radius-full)"></span>
          @for (w of ['60%', '80%', '70%', '55%', '75%']; track $index) {
            <div class="ing"><span class="sk" style="width: 44px; height: 16px"></span><span class="sk" [style.width]="w" style="height: 16px"></span></div>
          }
        </div>
        <div class="col steps">
          <span class="sk" style="width: 120px; height: 28px"></span>
          @for (i of [1, 2, 3]; track i) {
            <div class="step"><span class="sk dot"></span><div class="col"><span class="sk line"></span><span class="sk line" style="width: 70%"></span></div></div>
          }
        </div>
      </div>
    </div>
  `,
  styles: `
    .wrap { display: flex; flex-direction: column; gap: 32px; padding-bottom: 48px; overflow: hidden; }
    .hero, .intro, .body, .col { display: flex; flex-direction: column; }
    .intro { gap: 12px; padding-inline: var(--page-pad); }
    .photo { width: 100%; aspect-ratio: 4 / 3; border-radius: 0; }
    .hero { gap: 20px; }
    .title { width: 95%; height: 32px; }
    .title.short { width: 65%; }
    .line { width: 100%; height: 14px; }
    .stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 8px; }
    .stat { height: 70px; border-radius: 14px; }
    .body { gap: 32px; padding-inline: var(--page-pad); }
    .col { gap: 14px; flex: 1; }
    .ing { display: grid; grid-template-columns: 64px 1fr; gap: 10px; padding-block: 6px; }
    .step { display: grid; grid-template-columns: 44px 1fr; }
    .dot { width: 32px; height: 32px; border-radius: 50%; }
    @media (min-width: 640px) {
      .wrap { max-width: var(--page-max); margin: 0 auto; padding: 64px var(--page-pad) 64px; gap: 48px; }
      .hero { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 48px; align-items: center; }
      .photo { aspect-ratio: 1 / 1; border-radius: var(--radius-xl); }
      .intro, .body { padding-inline: 0; }
      .title { height: 48px; }
      .stats { grid-template-columns: repeat(4, minmax(0, 1fr)); }
      .stat { height: 76px; border-radius: var(--radius-lg); }
    }
    @media (min-width: 1024px) {
      .body { display: grid; grid-template-columns: 380px minmax(0, 1fr); gap: 64px; }
    }
  `,
})
export class DetailSkeletonComponent {}
