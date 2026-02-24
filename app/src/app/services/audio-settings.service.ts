import { Injectable, signal, effect, inject, untracked } from '@angular/core';
import { Subject, debounceTime } from 'rxjs';
import { IAudioSettingsService } from './audio-settings.service.interface';
import { IUserSettingsService } from './user-settings.service.interface';
import { IAudioSettings, PartialUserSettings } from '@shared';

@Injectable()
export class AudioSettingsService extends IAudioSettingsService {
  private readonly settingsService = inject(IUserSettingsService);
  private readonly UI_VOLUME_KEY = 'pokedex_ui_volume';
  private readonly CRIES_VOLUME_KEY = 'pokedex_cries_volume';

  // Subject to buffer rapid changes and sync to API with debounce (500ms)
  private syncSubject = new Subject<PartialUserSettings>();

  override uiVolume = signal(this.loadVolume(this.UI_VOLUME_KEY, 1.0));
  override criesVolume = signal(this.loadVolume(this.CRIES_VOLUME_KEY, 0.4));

  constructor() {
    super();
    
    /**
     * AUTO-SAVE EFFECT
     * This effect automatically monitors signals and persists to LocalStorage.
     * It also triggers the debounced API sync.
     */
    effect(() => {
      const ui = this.uiVolume();
      const cries = this.criesVolume();
      const settings = this.settingsService.allSettings();
      
      // Update LocalStorage whenever signals change
      localStorage.setItem(this.UI_VOLUME_KEY, ui.toString());
      localStorage.setItem(this.CRIES_VOLUME_KEY, cries.toString());

      // Trigger debounced API sync if user is logged in AND values actually changed
      const token = localStorage.getItem('pokedex_token');
      if (token && settings) {
        const hasChanged = ui !== settings.audio.uiVolume || cries !== settings.audio.criesVolume;
        if (hasChanged) {
          this.syncSubject.next({ audio: { uiVolume: ui, criesVolume: cries } });
        }
      }
    });

    // Handle debounced API calls to avoid spamming the server during slider movement
    this.syncSubject.pipe(
      debounceTime(500)
    ).subscribe(settings => {
      this.settingsService.updateSettings(settings).subscribe({
        error: (err) => console.warn('Failed to auto-save audio settings to API:', err)
      });
    });
  }

  override setUiVolume(value: number) {
    const clamped = this.clamp(value);
    this.uiVolume.set(clamped);
    // setItem is handled automatically by the effect
  }

  override setCriesVolume(value: number) {
    const clamped = this.clamp(value);
    this.criesVolume.set(clamped);
    // setItem is handled automatically by the effect
  }

  /**
   * Applies settings from the server.
   * Uses untracked to prevent circular sync loops.
   */
  override applySettings(settings: IAudioSettings) {
    untracked(() => {
      this.uiVolume.set(this.clamp(settings.uiVolume));
      this.criesVolume.set(this.clamp(settings.criesVolume));
    });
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
