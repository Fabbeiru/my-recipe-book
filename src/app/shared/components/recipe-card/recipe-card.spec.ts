import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { RecipeCardComponent } from './recipe-card';

describe('RecipeCardComponent', () => {
  let fixture: ComponentFixture<RecipeCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecipeCardComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(RecipeCardComponent);
    fixture.componentRef.setInput('recipe', {
      id: 'brownie', title: 'Brownie', summary: '', category: 'postre', ingredients: [], tags: [], related: [],
      prepTimeMinutes: 15, cookTimeMinutes: 25, restTimeMinutes: 15, servings: 8,
      createdAt: '2026-08-02', updatedAt: '2026-08-02', sources: [],
    });
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('enlaza a la receta y enseña el tiempo total', async () => {
    fixture.componentRef.setInput('showCategory', true);
    await fixture.whenStable();
    const a = (fixture.nativeElement as HTMLElement).querySelector('a')!;
    expect(a.getAttribute('href')).toBe('/recipes/brownie');
    expect(a.textContent).toContain('Postre · 55 min');
  });
});
