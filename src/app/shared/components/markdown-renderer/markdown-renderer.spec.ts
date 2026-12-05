import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MarkdownRendererComponent } from './markdown-renderer';

describe('MarkdownRendererComponent', () => {
  let fixture: ComponentFixture<MarkdownRendererComponent>;

  async function render(md: string): Promise<HTMLElement> {
    fixture.componentRef.setInput('content', md);
    await fixture.whenStable();
    return fixture.nativeElement.querySelector('.prose-content');
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [MarkdownRendererComponent] }).compileComponents();
    fixture = TestBed.createComponent(MarkdownRendererComponent);
  });

  it('da id a los títulos', async () => {
    const el = await render('## Pasos\n\n1. Uno');
    expect(el.querySelector('h2')?.id).toBe('pasos');
  });

  it('la numeración sigue después de una tabla que parte la lista', async () => {
    const el = await render('1. Uno\n2. Dos\n\n| a |\n|---|\n| b |\n\n3. Tres');
    const lists = el.querySelectorAll('ol');
    expect(lists.length).toBe(2);
    expect((lists[1] as HTMLElement).style.counterReset).toBe('step 2');
  });

  it('mete la sección de consejos en un recuadro, hasta el siguiente título', async () => {
    const el = await render('## Pasos\n\n1. Uno\n\n## Consejos\n\n- No batas de más\n\n## Notas\n\nOtra cosa');
    const aside = el.querySelector('aside.boxed')!;
    expect(aside.querySelector('h2')?.textContent).toBe('Consejos');
    expect(aside.querySelector('li')?.textContent).toBe('No batas de más');
    expect(aside.textContent).not.toContain('Otra cosa');
  });
});
