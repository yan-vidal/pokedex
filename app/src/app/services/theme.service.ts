import { Injectable, signal, effect } from '@angular/core';
import { IThemeService, PokedexTheme, ScreenMode } from './theme.service.interface';

interface ThemeColors {
  primary: string;
  dark: string;
  light: string;
  accent: string;
}

@Injectable({
  providedIn: 'root'
})
export class ThemeService implements IThemeService {
  private readonly THEME_KEY = 'pokedex_theme';
  private readonly MODE_KEY = 'pokedex_screen_mode';
  private readonly CRT_KEY = 'pokedex_crt_enabled';
  
  currentTheme = signal<PokedexTheme>(this.loadTheme());
  screenMode = signal<ScreenMode>(this.loadMode());
  crtEnabled = signal<boolean>(this.loadCrt());

  private readonly themes: Record<PokedexTheme, ThemeColors> = {
    // ... mantendo definições existentes
    red: { primary: '#dc2626', dark: '#991b1b', light: '#fca5a5', accent: '#FFD150' },
    yellow: { primary: '#FFD150', dark: '#b29238', light: '#ffe08c', accent: '#dc2626' },
    green: { primary: '#41A67E', dark: '#2d7a5a', light: '#7ed4b5', accent: '#FFD150' }
  };

  private readonly modes = {
    dark: {
      bg: '#0f172a', // Lighter bluish-grey (slate-900)
      text: '#10b981', // emerald-500
      border: '#1e293b', // slate-800
      buttonBg: '#0a0f1d', // Slightly darker than new bg
      scanline: 'rgba(0,0,0,0.15)'
    },
    retro: {
      bg: '#d1d1a7', // Slightly darker uniform retro beige
      text: '#2d3748', // slate-800
      border: '#a0aec0', // gray-400
      buttonBg: '#c2c28a', // Darker yellowish beige for contrast
      scanline: 'rgba(0,0,0,0.03)'
    }
  };

  constructor() {
    effect(() => {
      const colors = this.themes[this.currentTheme()];
      const mode = this.modes[this.screenMode()];
      const root = document.documentElement;
      
      root.style.setProperty('--pokedex-primary', colors.primary);
      root.style.setProperty('--pokedex-dark', colors.dark);
      root.style.setProperty('--pokedex-light', colors.light);
      root.style.setProperty('--pokedex-accent', colors.accent);

      root.style.setProperty('--screen-bg', mode.bg);
      root.style.setProperty('--screen-text', mode.text);
      root.style.setProperty('--screen-border', mode.border);
      root.style.setProperty('--screen-button-bg', mode.buttonBg);
      root.style.setProperty('--screen-scanline', mode.scanline);
      
      localStorage.setItem(this.THEME_KEY, this.currentTheme());
      localStorage.setItem(this.MODE_KEY, this.screenMode());
      localStorage.setItem(this.CRT_KEY, this.crtEnabled().toString());
    });
  }

  setTheme(theme: PokedexTheme) {
    this.currentTheme.set(theme);
  }

  toggleScreenMode() {
    this.screenMode.update(m => m === 'dark' ? 'retro' : 'dark');
  }

  toggleCrt() {
    this.crtEnabled.update(v => !v);
  }

  private loadTheme(): PokedexTheme {
    const saved = localStorage.getItem(this.THEME_KEY) as PokedexTheme;
    return (saved === 'red' || saved === 'yellow' || saved === 'green') ? saved : 'red';
  }

  private loadMode(): ScreenMode {
    const saved = localStorage.getItem(this.MODE_KEY) as ScreenMode;
    return (saved === 'dark' || saved === 'retro') ? saved : 'dark';
  }

  private loadCrt(): boolean {
    const saved = localStorage.getItem(this.CRT_KEY);
    return saved === null ? true : saved === 'true';
  }
}
