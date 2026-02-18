import { Injectable, inject } from '@angular/core';
import { IPokedexLiveAudioService } from './pokedex-live-audio.service.interface';
import { IAudioCoreService } from './audio-core.service.interface';

@Injectable({
  providedIn: 'root'
})
export class PokedexLiveAudioService extends IPokedexLiveAudioService {
  private readonly audioCore = inject(IAudioCoreService);
  private audioCtx: AudioContext | null = null;
  private nextStartTime = 0;
  private readonly SAMPLE_RATE = 24000;

  override async playChunk(pcmData: ArrayBuffer): Promise<void> {
    if (!this.audioCtx) {
      this.audioCtx = this.audioCore.getContext();
    }

    if (!this.audioCtx) return;

    const int16Array = new Int16Array(pcmData);
    const float32Array = new Float32Array(int16Array.length);
    
    for (let i = 0; i < int16Array.length; i++) {
      float32Array[i] = int16Array[i] / 32768.0;
    }

    const audioBuffer = this.audioCtx.createBuffer(1, float32Array.length, this.SAMPLE_RATE);
    audioBuffer.getChannelData(0).set(float32Array);

    const source = this.audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.audioCtx.destination);

    const currentTime = this.audioCtx.currentTime;
    if (this.nextStartTime < currentTime) {
      this.nextStartTime = currentTime;
    }

    source.start(this.nextStartTime);
    this.nextStartTime += audioBuffer.duration;
  }

  override stop(): void {
    this.nextStartTime = 0;
  }
}
