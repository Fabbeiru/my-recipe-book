import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { ThemeService } from './theme';

// jsdom no implementa matchMedia (ThemeService lo usa para el tema inicial)
function stubMatchMedia(): void {
  window.matchMedia ??= ((query: string) => ({ matches: false, media: query }) as MediaQueryList);
}

describe('ThemeService', () => {
  let service: ThemeService;

  beforeEach(() => {
    stubMatchMedia();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ThemeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
