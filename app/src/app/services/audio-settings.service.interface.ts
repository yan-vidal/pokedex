import { Signal } from '@angular/core';

export abstract class IAudioSettingsService {
  abstract uiVolume: Signal<number>;
  abstract criesVolume: Signal<number>;
  abstract setUiVolume(value: number): void;
  abstract setCriesVolume(value: number): void;
}
