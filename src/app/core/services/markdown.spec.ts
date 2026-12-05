import { TestBed } from '@angular/core/testing';

import { MarkdownService } from './markdown';

describe('MarkdownService', () => {
  let service: MarkdownService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MarkdownService);
    // El sanitizador avisa por consola cada vez que quita algo; aquí es lo esperado
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('conserva el marcado normal de una receta', () => {
    const html = service.render(
      '## Ingredientes\n\n- 200 g de harina\n- **2** huevos\n\n| Paso | Min |\n|---|---|\n| Batir | 5 |\n\n![tortitas](assets/images/recipes/tortitas.jpeg)\n\n[fuente](https://example.com)',
    );
    expect(html).toContain('<h2>Ingredientes</h2>');
    expect(html).toContain('<li>200 g de harina</li>');
    expect(html).toContain('<strong>2</strong>');
    expect(html).toContain('<table>');
    expect(html).toContain('src="assets/images/recipes/tortitas.jpeg"');
    expect(html).toContain('href="https://example.com"');
  });

  it('elimina scripts', () => {
    const html = service.render('Hola\n\n<script>alert(1)</script>');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('alert(1)');
  });

  it('elimina manejadores de eventos', () => {
    const html = service.render('<img src="x.png" onerror="alert(1)">');
    expect(html).toContain('src="x.png"');
    expect(html).not.toContain('onerror');
  });

  it('neutraliza enlaces javascript:', () => {
    const html = service.render('[pulsa](javascript:alert(1))');
    // Angular no borra el enlace: le antepone "unsafe:" y así deja de ejecutarse
    expect(html).not.toContain('href="javascript:');
    expect(html).toContain('href="unsafe:javascript:');
  });

  it('elimina iframes', () => {
    const html = service.render('<iframe src="https://evil.example"></iframe>');
    expect(html).not.toContain('<iframe');
  });
});
