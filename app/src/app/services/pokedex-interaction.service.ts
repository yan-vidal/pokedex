import { Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { IPokedexInteractionService, PokedexSide } from './pokedex-interaction.service.interface';

@Injectable()
export class PokedexInteractionService implements IPokedexInteractionService {
  public readonly shellDoubleClick$ = new Subject<PokedexSide>();
  
  private readonly _isThinking = signal(false);
  private readonly _isSpeaking = signal(false);
  private readonly _audioVolume = signal(0);
  private readonly _errorMessage = signal<string | null>(null);
  private _errorTimeout: ReturnType<typeof setTimeout> | null = null;

  public readonly isThinking = this._isThinking.asReadonly();
  public readonly isSpeaking = this._isSpeaking.asReadonly();
  public readonly audioVolume = this._audioVolume.asReadonly();
  public readonly errorMessage = this._errorMessage.asReadonly();

  setThinking(state: boolean): void {
    console.log(`[InteractionService] Setting thinking to: ${state}`);
    this._isThinking.set(state);
  }

  setSpeaking(state: boolean): void {
    console.log(`[InteractionService] Setting speaking to: ${state}`);
    this._isSpeaking.set(state);
    if (!state) this._audioVolume.set(0);
  }

  setVolume(volume: number): void {
    if (volume > 0.001 || volume === 0) {
      this._audioVolume.set(volume);
    }
  }

  setErrorMessage(message: string | null): void {
    if (this._errorTimeout) {
      clearTimeout(this._errorTimeout);
    }
    this._errorMessage.set(message);
    if (message) {
      this._errorTimeout = setTimeout(() => {
        this._errorMessage.set(null);
      }, 6000);
    }
  }
}
