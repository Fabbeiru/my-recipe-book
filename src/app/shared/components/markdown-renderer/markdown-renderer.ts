import { Component, ElementRef, ViewEncapsulation, effect, inject, input, output } from '@angular/core';
import { MarkdownService } from '../../../core/services/markdown';

export interface MarkdownHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

/** Títulos de sección que se pintan como recuadro aparte en vez de como texto corrido. */
const BOXED_SECTIONS = /^consejos?$/i;

@Component({
  selector: 'markdown-renderer',
  standalone: true,
  templateUrl: './markdown-renderer.html',
  styleUrl: './markdown-renderer.scss',
  // El HTML llega por innerHTML y Angular no le pone sus atributos de
  // encapsulación: los estilos van sin encapsular, acotados a .prose-content
  encapsulation: ViewEncapsulation.None,
})
export class MarkdownRendererComponent {
  private markdownService = inject(MarkdownService);
  private el = inject(ElementRef);

  readonly content = input.required<string>();
  readonly headingsChange = output<MarkdownHeading[]>();

  constructor() {
    effect(() => {
      const rendered = this.markdownService.render(this.content());
      const container: HTMLElement = this.el.nativeElement.querySelector('.prose-content');
      container.innerHTML = rendered;
      this.continueNumbering(container);
      this.boxSections(container);
      this.headingsChange.emit(this.assignHeadingIds(container));
    });
  }

  /**
   * Una tabla o un párrafo dentro de los pasos parte la lista en dos <ol>, y
   * marked pone start="6" en el segundo. Los números son un contador CSS, así
   * que hay que decirle por dónde va.
   */
  private continueNumbering(container: HTMLElement): void {
    container.querySelectorAll<HTMLOListElement>('ol[start]').forEach(ol => {
      ol.style.counterReset = `step ${ol.start - 1}`;
    });
  }

  /** "## Consejos" y lo que le sigue hasta el siguiente h2 pasan a un <aside>. */
  private boxSections(container: HTMLElement): void {
    container.querySelectorAll('h2').forEach(h2 => {
      if (!BOXED_SECTIONS.test(h2.textContent?.trim() ?? '')) return;
      const aside = document.createElement('aside');
      aside.className = 'boxed';
      h2.before(aside);
      let node: ChildNode | null = h2;
      while (node && !(node !== h2 && node.nodeName === 'H2')) {
        const next: ChildNode | null = node.nextSibling;
        aside.appendChild(node);
        node = next;
      }
    });
  }

  private assignHeadingIds(container: HTMLElement): MarkdownHeading[] {
    const seen = new Set<string>();
    const headings: MarkdownHeading[] = [];

    container.querySelectorAll('h2, h3').forEach((el) => {
      const text = el.textContent?.trim() ?? '';
      const base = text
        .toLowerCase()
        .normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || 'seccion';

      let id = base;
      let n = 1;
      while (seen.has(id)) id = `${base}-${++n}`;
      seen.add(id);

      el.id = id;
      headings.push({ id, text, level: el.tagName === 'H2' ? 2 : 3 });
    });

    return headings;
  }
}
