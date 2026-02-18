import { Injectable, signal, OnDestroy, Inject } from '@angular/core';
import { ICryAudioService } from './cry-audio.service.interface';
import { IAudioSettingsService } from './audio-settings.service.interface';
import { IAudioCoreService } from './audio-core.service.interface';

@Injectable()
export class CryAudioService extends ICryAudioService implements OnDestroy {
  private readonly audioSettings: IAudioSettingsService;
  private readonly audioCore: IAudioCoreService;

  override barHeights = signal<number[]>([20, 20, 20, 20, 20, 20, 20]);
  override isPlaying = signal(false);
  override isVibrating = signal(false);

  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private audioTag: HTMLAudioElement | null = null;
  private animationFrame: number | null = null;
  private delayTimeout: any = null;

  constructor(
    @Inject(IAudioSettingsService) audioSettings: IAudioSettingsService,
    @Inject(IAudioCoreService) audioCore: IAudioCoreService,
  ) {
    super();
    this.audioSettings = audioSettings;
    this.audioCore = audioCore;
    this.initAudioEngine();
  }

  private initAudioEngine() {
    if (this.audioTag) return;

    const ctx = this.audioCore.getContext();
    if (!ctx) return;

    this.audioTag = new Audio();
    this.audioTag.crossOrigin = "anonymous";
    this.audioTag.preload = "auto";
    
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.6;

    this.gainNode = ctx.createGain();

    try {
      this.sourceNode = ctx.createMediaElementSource(this.audioTag);
      
      this.sourceNode.connect(this.analyser);
      this.analyser.connect(this.gainNode);
      this.gainNode.connect(ctx.destination);
    } catch (e) {
      console.warn('Audio graph connection failed', e);
    }

    this.audioTag.onended = () => this.stop();
  }

  override async play(url: string): Promise<void> {
    if (!url) return;

    this.initAudioEngine();
    this.stop();

    const ctx = this.audioCore.getContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume();
    }

    if (this.audioTag && this.gainNode) {
      this.audioTag.src = url;
      
      const targetVolume = this.audioSettings.criesVolume() * 0.3;
      this.gainNode.gain.setValueAtTime(targetVolume, ctx!.currentTime);
      
      this.isPlaying.set(true);
      
      this.audioTag.play().then(() => {
        if (this.delayTimeout) clearTimeout(this.delayTimeout);
        this.delayTimeout = setTimeout(() => {
          if (this.isPlaying()) {
            this.isVibrating.set(true);
            this.startAnalysisLoop();
          }
        }, 350);
      }).catch(err => {
        console.warn('Pokemon cry play failed', err);
        this.isPlaying.set(false);
      });
    }
  }

  override stop(): void {
    this.isPlaying.set(false);
    this.isVibrating.set(false);
    this.barHeights.set([20, 20, 20, 20, 20, 20, 20]);
    
    if (this.delayTimeout) {
      clearTimeout(this.delayTimeout);
      this.delayTimeout = null;
    }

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
  }
}
