import { Signal } from '@angular/core';
import { IAudioSettings } from '@shared';

export abstract class IAudioSettingsService {
  abstract uiVolume: Signal<number>;
  abstract criesVolume: Signal<number>;
  abstract setUiVolume(value: number): void;
  abstract setCriesVolume(value: number): void;
  abstract applySettings(settings: IAudioSettings): void;
}
