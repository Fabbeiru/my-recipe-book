import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { App } from './app';

// jsdom no implementa matchMedia (ThemeService lo usa para el tema inicial)
function stubMatchMedia(): void {
  window.matchMedia ??= ((query: string) => ({ matches: false, media: query }) as MediaQueryList);
}

describe('App', () => {
  beforeEach(async () => {
    stubMatchMedia();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the logo', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    // Solo el logo, sin texto visible: el nombre lo lleva el enlace
    expect(compiled.querySelector('a.logo')?.getAttribute('aria-label')).toContain('my recipe book');
  });
});
