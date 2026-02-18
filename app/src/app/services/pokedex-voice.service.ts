import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class PokedexVoiceService {
  private synthesis = window.speechSynthesis;
  private voice: SpeechSynthesisVoice | null = null;

  constructor() {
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

  speak(text: string, interrupt = false): void {
    if (interrupt && this.synthesis.speaking) {
      this.synthesis.cancel();
    }

    if (!text.trim()) return;

    const utterance = new SpeechSynthesisUtterance(text);
    if (this.voice) {
      utterance.voice = this.voice;
    }
    
    utterance.rate = 1.0;
    utterance.pitch = 0.9;
    
    this.synthesis.speak(utterance);
  }

  stop(): void {
    this.synthesis.cancel();
  }
}
