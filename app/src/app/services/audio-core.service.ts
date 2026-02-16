import { Injectable } from '@angular/core';
import { IAudioCoreService } from './audio-core.service.interface';

@Injectable({
  providedIn: 'root'
})
export class AudioCoreService implements IAudioCoreService {
  private audioCtx: AudioContext | null = null;

  getContext(): AudioContext | null {
    if (!this.audioCtx) {
      const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    return this.audioCtx;
  }
}
