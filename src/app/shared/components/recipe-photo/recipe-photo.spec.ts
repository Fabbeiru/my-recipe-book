import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { RecipePhotoComponent } from './recipe-photo';

describe('RecipePhotoComponent', () => {
  let fixture: ComponentFixture<RecipePhotoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecipePhotoComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(RecipePhotoComponent);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('sin foto pinta el hueco de foto pendiente', () => {
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Foto pendiente');
  });

  it('con foto pinta la imagen con su alt', async () => {
    fixture.componentRef.setInput('src', 'assets/x.jpeg');
    fixture.componentRef.setInput('alt', 'Tortitas');
    await fixture.whenStable();
    const img = (fixture.nativeElement as HTMLElement).querySelector('img');
    expect(img?.getAttribute('alt')).toBe('Tortitas');
    expect(img?.getAttribute('loading')).toBe('lazy');
  });
});
