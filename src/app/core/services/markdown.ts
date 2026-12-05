import { Injectable, SecurityContext, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { marked } from 'marked';

@Injectable({
  providedIn: 'root'
})
export class MarkdownService {
  private readonly sanitizer = inject(DomSanitizer);

  constructor() {
    marked.setOptions({
      gfm: true,      // GitHub Flavored Markdown — tablas, código, etc.
      breaks: true,   // saltos de línea con \n
    });
  }

  /**
   * Markdown → HTML ya sanitizado. marked deja pasar HTML crudo tal cual
   * (<script>, onerror=, href="javascript:"...), y el resultado acaba en
   * innerHTML, que Angular no protege. Lo pasamos por el mismo sanitizador
   * que Angular aplica a [innerHTML]: quita scripts, manejadores de eventos
   * y URLs peligrosas, y conserva el marcado normal (títulos, listas, tablas,
   * enlaces, imágenes, class/id).
   */
  render(markdown: string): string {
    const html = marked.parse(markdown) as string;
    return this.sanitizer.sanitize(SecurityContext.HTML, html) ?? '';
  }
}
