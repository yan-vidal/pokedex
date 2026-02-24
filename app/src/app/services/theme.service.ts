import { Injectable, signal, effect, inject, untracked } from '@angular/core';
import { Subject, debounceTime } from 'rxjs';
import { IThemeService, PokedexTheme, ScreenMode } from './theme.service.interface';
import { IUserSettingsService } from './user-settings.service.interface';
import { IImageSettings, PartialUserSettings } from '@shared';

interface ThemeColors {
  primary: string;
  dark: string;
  light: string;
  accent: string;
}

@Injectable({
  providedIn: 'root'
})
export class ThemeService extends IThemeService {
  private readonly settingsService = inject(IUserSettingsService);
  private readonly THEME_KEY = 'pokedex_theme';
  private readonly MODE_KEY = 'pokedex_screen_mode';
  private readonly CRT_KEY = 'pokedex_crt_enabled';

  // Subject for debounced API sync (500ms)
  private syncSubject = new Subject<PartialUserSettings>();
  
  override currentTheme = signal<PokedexTheme>(this.loadTheme());
  override screenMode = signal<ScreenMode>(this.loadMode());
  override crtEnabled = signal<boolean>(this.loadCrt());

  private readonly themes: Record<PokedexTheme, ThemeColors> = {
    // ... mantendo definições existentes
    red: { primary: '#dc2626', dark: '#991b1b', light: '#fca5a5', accent: '#FFD150' },
    yellow: { primary: '#FFD150', dark: '#b29238', light: '#ffe08c', accent: '#dc2626' },
    green: { primary: '#41A67E', dark: '#2d7a5a', light: '#7ed4b5', accent: '#FFD150' }
  };

  private readonly modes: Record<ScreenMode, { bg: string; text: string; border: string; buttonBg: string; scanline: string }> = {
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
    super();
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

      // Sync to API with debounce AND check for changes
      const token = localStorage.getItem('pokedex_token');
      const settings = this.settingsService.allSettings();
      if (token && settings) {
        const theme = this.currentTheme();
        const mode = this.screenMode();
        const crt = this.crtEnabled();
        
        const hasChanged = theme !== settings.image.pokedexTheme || 
                           mode !== settings.image.screenMode || 
                           crt !== settings.image.crtEnabled;

        if (hasChanged) {
          this.syncSubject.next({ 
            image: { pokedexTheme: theme, screenMode: mode, crtEnabled: crt } 
          });
        }
      }
    });

    // Handle debounced API synchronization
    this.syncSubject.pipe(
      debounceTime(500)
    ).subscribe(settings => {
      this.settingsService.updateSettings(settings).subscribe({
        error: (err) => console.warn('Failed to auto-save theme settings to API:', err)
      });
    });
  }

  override setTheme(theme: PokedexTheme) {
    this.currentTheme.set(theme);
  }

  override toggleScreenMode() {
    this.screenMode.update(m => m === 'dark' ? 'retro' : 'dark');
  }

  override toggleCrt() {
    this.crtEnabled.update(v => !v);
  }

  /**
   * Applies settings from server and syncs local storage
   * Uses untracked to prevent circular sync loops.
   */
  override applySettings(settings: IImageSettings) {
    untracked(() => {
      this.currentTheme.set(settings.pokedexTheme);
      this.screenMode.set(settings.screenMode);
      this.crtEnabled.set(settings.crtEnabled);
    });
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
