import { Injectable, signal, inject, OnDestroy } from '@angular/core';
import { IPokemonCryAudioService } from './pokemon-cry-audio.service.interface';
import { IAudioSettingsService } from './audio-settings.service.interface';

@Injectable({
  providedIn: 'root'
})
export class PokemonCryAudioService extends IPokemonCryAudioService implements OnDestroy {
  private readonly audioSettings = inject(IAudioSettingsService);

  override barHeights = signal<number[]>([20, 20, 20, 20, 20, 20, 20]);
  override isPlaying = signal(false);

  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private audioTag: HTMLAudioElement | null = null;
  private animationFrame: number | null = null;

  private initAudioEngine() {
    if (this.audioTag) return;

    this.audioTag = new Audio();
    this.audioTag.crossOrigin = "anonymous";
    
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.audioCtx = new AudioContextClass();
    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.6;

    this.sourceNode = this.audioCtx.createMediaElementSource(this.audioTag);
    this.sourceNode.connect(this.analyser);
    this.analyser.connect(this.audioCtx.destination);

    this.audioTag.onended = () => this.stop();
  }

  override play(url: string): void {
    if (!url) return;

    this.initAudioEngine();
    this.stop();

    if (this.audioCtx?.state === 'suspended') {
      this.audioCtx.resume();
    }

    this.audioTag!.src = url;
    this.audioTag!.volume = this.audioSettings.criesVolume();
    this.isPlaying.set(true);
    
    this.audioTag!.play().then(() => {
      this.startAnalysisLoop();
    }).catch(err => {
      console.warn('Pokemon cry play failed', err);
      this.isPlaying.set(false);
    });
  }

  override stop(): void {
    this.isPlaying.set(false);
    this.barHeights.set([20, 20, 20, 20, 20, 20, 20]);
    if (this.audioTag) {
      this.audioTag.pause();
    }
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }

  private startAnalysisLoop() {
    if (!this.analyser) return;
    
    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    const update = () => {
      if (!this.isPlaying()) return;
      
      this.analyser!.getByteFrequencyData(dataArray);
      
      let totalAmplitude = 0;
      let weightedSum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        totalAmplitude += dataArray[i];
        weightedSum += dataArray[i] * i;
      }
      
      const centroid = totalAmplitude > 0 ? weightedSum / totalAmplitude : bufferLength / 4;
      const step = Math.max(2, centroid / 4);
      const newHeights = [];
      
      for (let i = -3; i <= 3; i++) {
        const targetIdx = Math.round(centroid + (i * step));
        const safeIdx = Math.max(0, Math.min(bufferLength - 1, targetIdx));
        const val = dataArray[safeIdx];
        const height = Math.max(15, (val / 255) * 100 * 1.5);
        newHeights.push(height);
      }
      
      this.barHeights.set(newHeights);
      this.animationFrame = requestAnimationFrame(update);
    };
    
    if (this.animationFrame) cancelAnimationFrame(this.animationFrame);
    update();
  }

  ngOnDestroy() {
    this.stop();
    if (this.audioCtx) {
      this.audioCtx.close();
    }
  }
}
