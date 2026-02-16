import { WritableSignal } from '@angular/core';

export type PokedexTheme = 'red' | 'yellow' | 'green';
export type ScreenMode = 'dark' | 'retro';

export abstract class IThemeService {
  abstract currentTheme: WritableSignal<PokedexTheme>;
  abstract screenMode: WritableSignal<ScreenMode>;
  abstract crtEnabled: WritableSignal<boolean>;

  abstract setTheme(theme: PokedexTheme): void;
  abstract toggleScreenMode(): void;
  abstract toggleCrt(): void;
}
