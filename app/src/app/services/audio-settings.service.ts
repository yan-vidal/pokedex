import { Injectable, signal } from '@angular/core';
import { IAudioSettingsService } from './audio-settings.service.interface';

@Injectable({
  providedIn: 'root'
})
export class AudioSettingsService extends IAudioSettingsService {
  override uiVolume = signal(1.0);
  
  override criesVolume = signal(1.0);

  override setUiVolume(value: number) {
    this.uiVolume.set(this.clamp(value));
  }

  override setCriesVolume(value: number) {
    this.criesVolume.set(this.clamp(value));
  }

  private clamp(value: number): number {
    return Math.max(0, Math.min(1, value));
  }
}
