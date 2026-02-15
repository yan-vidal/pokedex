import { Injectable, signal, effect } from '@angular/core';

export type PokedexTheme = 'red' | 'yellow' | 'green';

interface ThemeColors {
  primary: string;
  dark: string;
  light: string;
  accent: string;
}

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly THEME_KEY = 'pokedex_theme';
  
  currentTheme = signal<PokedexTheme>(this.loadTheme());

  private readonly themes: Record<PokedexTheme, ThemeColors> = {
    red: {
      primary: '#dc2626',
      dark: '#991b1b',
      light: '#fca5a5',
      accent: '#FFD150' // Yellow accent
    },
    yellow: {
      primary: '#FFD150', 
      dark: '#b29238',    
      light: '#ffe08c',
      accent: '#dc2626' // Red accent
    },
    green: {
      primary: '#41A67E', 
      dark: '#2d7a5a',    
      light: '#7ed4b5',
      accent: '#FFD150' // Keep yellow
    }
  };

  constructor() {
    // Apply theme to document root whenever it changes
    effect(() => {
      const colors = this.themes[this.currentTheme()];
      const root = document.documentElement;
      
      root.style.setProperty('--pokedex-primary', colors.primary);
      root.style.setProperty('--pokedex-dark', colors.dark);
      root.style.setProperty('--pokedex-light', colors.light);
      root.style.setProperty('--pokedex-accent', colors.accent);
      
      localStorage.setItem(this.THEME_KEY, this.currentTheme());
    });
  }

  setTheme(theme: PokedexTheme) {
    this.currentTheme.set(theme);
  }

  private loadTheme(): PokedexTheme {
    const saved = localStorage.getItem(this.THEME_KEY) as PokedexTheme;
    return (saved === 'red' || saved === 'yellow' || saved === 'green') ? saved : 'red';
  }
}
