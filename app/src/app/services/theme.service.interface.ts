import { WritableSignal } from '@angular/core';
import { IImageSettings, PokedexTheme, ScreenMode } from '@shared';

export { PokedexTheme, ScreenMode };

export abstract class IThemeService {
  abstract currentTheme: WritableSignal<PokedexTheme>;
  abstract screenMode: WritableSignal<ScreenMode>;
  abstract crtEnabled: WritableSignal<boolean>;

  abstract setTheme(theme: PokedexTheme): void;
  abstract toggleScreenMode(): void;
  abstract toggleCrt(): void;
  abstract applySettings(settings: IImageSettings): void;
}
