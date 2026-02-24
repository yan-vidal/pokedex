import { Injectable, Inject } from '@angular/core';
import { IPokedexInteractionService } from './pokedex-interaction.service.interface';

@Injectable({
  providedIn: 'root'
})
export class PokedexVoiceService {
  private synthesis = window.speechSynthesis;
  private voice: SpeechSynthesisVoice | null = null;
  private animationFrame: number | null = null;
  private currentSimulatedVolume = 0;
  private targetSimulatedVolume = 0;
  private lastUpdateTime = 0;

  constructor(
    @Inject(IPokedexInteractionService) private readonly interactionService: IPokedexInteractionService
  ) {
    this.initVoice();
  }

  private initVoice() {
    const loadVozes = () => {
      const voices = this.synthesis.getVoices();
      this.voice = voices.find(v => v.lang === 'pt-BR') || 
                   voices.find(v => v.lang.startsWith('pt')) || 
                   voices[0];
    };
    if (this.synthesis.onvoiceschanged !== undefined) {
      this.synthesis.onvoiceschanged = loadVozes;
    }
    loadVozes();
  }

  private startSimulatedVolume() {
    if (this.animationFrame) return;

    this.lastUpdateTime = performance.now();
    this.interactionService.setSpeaking(true);
    
    const update = (now: number) => {
      const isActuallySpeaking = this.synthesis.speaking;
      
      if (isActuallySpeaking) {
        if (now - this.lastUpdateTime > 150) {
          this.targetSimulatedVolume = Math.random() > 0.3 ? (0.4 + Math.random() * 0.5) : (0.1 + Math.random() * 0.2);
          this.lastUpdateTime = now;
        }
      } else {
        this.targetSimulatedVolume = 0.1;
      }

      const lerpFactor = isActuallySpeaking ? 0.12 : 0.05; 
      this.currentSimulatedVolume += (this.targetSimulatedVolume - this.currentSimulatedVolume) * lerpFactor;

      this.interactionService.setVolume(this.currentSimulatedVolume);
      this.animationFrame = requestAnimationFrame(update);
    };

    this.animationFrame = requestAnimationFrame(update);
  }

  private stopSimulatedVolume() {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
    this.currentSimulatedVolume = 0;
    this.targetSimulatedVolume = 0;
    this.interactionService.setVolume(0);
    this.interactionService.setSpeaking(false);
  }

  speak(text: string, interrupt = false): void {
    if (interrupt) {
      this.stop();
    }

    if (!text.trim()) return;

    const utterance = new SpeechSynthesisUtterance(text);
    if (this.voice) {
      utterance.voice = this.voice;
    }
    
    utterance.rate = 1.0;
    utterance.pitch = 0.9;

    utterance.onstart = () => {
      this.startSimulatedVolume();
    };

    utterance.onend = () => {
      setTimeout(() => {
        if (!this.synthesis.speaking) {
          this.stopSimulatedVolume();
        }
      }, 300);
    };

    utterance.onerror = (event) => {
      console.error('Speech synthesis error:', event);
      this.stopSimulatedVolume();
    };
    
    this.synthesis.speak(utterance);
  }

  stop(): void {
    this.synthesis.cancel();
    this.stopSimulatedVolume();
  }
}
