import { Injectable, signal, effect } from '@angular/core';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'theme';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly media = window.matchMedia('(prefers-color-scheme: dark)');
  // Solo hay valor guardado si la persona ha pulsado el botón: mientras no,
  // se sigue al sistema, también si cambia con la página abierta.
  private readonly saved = signal<Theme | null>(localStorage.getItem(STORAGE_KEY) as Theme | null);
  private readonly systemDark = signal(this.media.matches);

  readonly theme = () => this.saved() ?? (this.systemDark() ? 'dark' : 'light');
  readonly isDark = () => this.theme() === 'dark';

  constructor() {
    this.media.addEventListener?.('change', e => this.systemDark.set(e.matches));
    effect(() => {
      document.documentElement.classList.toggle('dark', this.isDark());
    });
  }

  toggle(): void {
    const next: Theme = this.isDark() ? 'light' : 'dark';
    localStorage.setItem(STORAGE_KEY, next);
    this.saved.set(next);
  }
}
