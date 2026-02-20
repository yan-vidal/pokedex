import { Injectable, Inject } from '@angular/core';
import { IPokedexLiveAudioService } from './pokedex-live-audio.service.interface';
import { IAudioCoreService } from './audio-core.service.interface';
import { IPokedexInteractionService } from './pokedex-interaction.service.interface';

@Injectable()
export class PokedexLiveAudioService extends IPokedexLiveAudioService {
  private readonly audioCore: IAudioCoreService;
  private readonly interactionService: IPokedexInteractionService;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private nextStartTime = 0;
  private readonly SAMPLE_RATE = 24000;
  private leftoverByte: Uint8Array | null = null;
  private activeSources: AudioBufferSourceNode[] = [];
  private animationFrame: number | null = null;
  // Buffer to accumulate initial micro-chunks until we have enough for smooth playback. This is crucial to avoid stuttering at the start of speech. 
  private initialAccumulator: Uint8Array = new Uint8Array(0);
  private readonly MIN_INITIAL_BUFFER = 4000; // ~80ms of audio

  constructor(
    @Inject(IAudioCoreService) audioCore: IAudioCoreService,
    @Inject(IPokedexInteractionService) interactionService: IPokedexInteractionService
  ) {
    super();
    this.audioCore = audioCore;
    this.interactionService = interactionService;
  }

  private initAnalyser() {
    if (this.analyser || !this.audioCtx) return;
    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.4;
    this.analyser.connect(this.audioCtx.destination);
  }

  private startAnalysisLoop() {
    if (this.animationFrame || !this.analyser) return;

    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const update = () => {
      if (this.activeSources.length === 0) {
        this.interactionService.setVolume(0);
        this.animationFrame = null;
        return;
      }

      this.analyser!.getByteFrequencyData(dataArray);
      
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += dataArray[i];
      }
      const average = sum / bufferLength;
      const normalizedVolume = average / 255;
      
      this.interactionService.setVolume(normalizedVolume);
      this.animationFrame = requestAnimationFrame(update);
    };

    this.animationFrame = requestAnimationFrame(update);
  }

  override async playChunk(pcmData: ArrayBuffer): Promise<void> {
    if (!this.audioCtx) {
      this.audioCtx = this.audioCore.getContext();
      this.initAnalyser();
    }

    if (!this.audioCtx || !this.analyser) return;

    const currentChunk = new Uint8Array(pcmData);

    // if not playing, accumulate initial micro-chunks
    if (this.activeSources.length === 0) {
      const newAccumulator = new Uint8Array(this.initialAccumulator.length + currentChunk.length);
      newAccumulator.set(this.initialAccumulator);
      newAccumulator.set(currentChunk, this.initialAccumulator.length);
      this.initialAccumulator = newAccumulator;

      // If we still don't have enough data for smooth speech, wait for the next chunk
      if (this.initialAccumulator.length < this.MIN_INITIAL_BUFFER) {
        return;
      }

      // We have enough! Process the accumulated data for the first playback to ensure smooth start
      const pcmToPlay = this.initialAccumulator.buffer;
      this.initialAccumulator = new Uint8Array(0);
      await this.internalPlay(pcmToPlay);
    } else {
      // If the stream has already started, process directly to maintain chaining
      await this.internalPlay(pcmData);
    }
  }

  private async internalPlay(pcmData: ArrayBuffer): Promise<void> {
    if (!this.audioCtx || !this.analyser) return;

    let dataToProcess: Uint8Array;
    if (this.leftoverByte) {
      dataToProcess = new Uint8Array(this.leftoverByte.length + pcmData.byteLength);
      dataToProcess.set(this.leftoverByte);
      dataToProcess.set(new Uint8Array(pcmData), this.leftoverByte.length);
      this.leftoverByte = null;
    } else {
      dataToProcess = new Uint8Array(pcmData);
    }

    if (dataToProcess.byteLength % 2 !== 0) {
      this.leftoverByte = dataToProcess.slice(-1);
      dataToProcess = dataToProcess.slice(0, -1);
    }

    if (dataToProcess.length === 0) return;

    const int16Array = new Int16Array(dataToProcess.buffer);
    const float32Array = new Float32Array(int16Array.length);
    
    for (let i = 0; i < int16Array.length; i++) {
      float32Array[i] = int16Array[i] / 32768.0;
    }

    const audioBuffer = this.audioCtx.createBuffer(1, float32Array.length, this.SAMPLE_RATE);
    audioBuffer.getChannelData(0).set(float32Array);

    const source = this.audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.analyser);

    const currentTime = this.audioCtx.currentTime;
    
    // beginning of stream, start immediately
    if (this.activeSources.length === 0) {
      this.nextStartTime = currentTime;
    }
    // linear chaining
    else if (this.nextStartTime < currentTime) {
      this.nextStartTime = currentTime;
    }

    source.onended = () => {
      this.activeSources = this.activeSources.filter(s => s !== source);
      if (this.activeSources.length === 0) {
        this.interactionService.setVolume(0);
        this.interactionService.setSpeaking(false);
      }
    };

    if (this.activeSources.length === 0) {
      this.interactionService.setSpeaking(true);
      this.startAnalysisLoop();
    }
    
    this.activeSources.push(source);
    source.start(this.nextStartTime);
    this.nextStartTime += audioBuffer.duration;
  }

  override stop(): void {
    this.activeSources.forEach(s => {
      try { s.stop(); } catch (e) {}
    });
    this.activeSources = [];
    this.nextStartTime = 0;
    this.initialAccumulator = new Uint8Array(0);
    this.interactionService.setVolume(0);
    this.interactionService.setSpeaking(false);
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }
}
