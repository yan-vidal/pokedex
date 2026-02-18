import { Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { IPokedexInteractionService, PokedexSide } from './pokedex-interaction.service.interface';

@Injectable()
export class PokedexInteractionService implements IPokedexInteractionService {
  public readonly shellDoubleClick$ = new Subject<PokedexSide>();
  
  private readonly _isThinking = signal(false);
  private readonly _isSpeaking = signal(false);
  private readonly _audioVolume = signal(0);

  public readonly isThinking = this._isThinking.asReadonly();
  public readonly isSpeaking = this._isSpeaking.asReadonly();
  public readonly audioVolume = this._audioVolume.asReadonly();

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
      console.log(`[InteractionService] Setting volume to: ${volume.toFixed(4)}`);
      this._audioVolume.set(volume);
    }
  }
}
