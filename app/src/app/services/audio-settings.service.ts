import { Injectable, signal } from '@angular/core';
import { IAudioSettingsService } from './audio-settings.service.interface';

@Injectable({
  providedIn: 'root'
})
export class AudioSettingsService extends IAudioSettingsService {
  private readonly UI_VOLUME_KEY = 'pokedex_ui_volume';
  private readonly CRIES_VOLUME_KEY = 'pokedex_cries_volume';

  override uiVolume = signal(this.loadVolume(this.UI_VOLUME_KEY, 1.0));
  
  override criesVolume = signal(this.loadVolume(this.CRIES_VOLUME_KEY, 1.0));

  override setUiVolume(value: number) {
    const clamped = this.clamp(value);
    this.uiVolume.set(clamped);
    localStorage.setItem(this.UI_VOLUME_KEY, clamped.toString());
  }

  override setCriesVolume(value: number) {
    const clamped = this.clamp(value);
    this.criesVolume.set(clamped);
    localStorage.setItem(this.CRIES_VOLUME_KEY, clamped.toString());
  }

  /** Ensures volume stays between 0.0 and 1.0 */
  private clamp(value: number): number {
    return Math.max(0, Math.min(1, value));
  }

  private loadVolume(key: string, defaultValue: number): number {
    try {
      const saved = localStorage.getItem(key);
      return saved !== null ? this.clamp(parseFloat(saved)) : defaultValue;
    } catch {
      return defaultValue;
    }
  }
}
