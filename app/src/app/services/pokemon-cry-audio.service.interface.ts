import { Signal } from '@angular/core';

export abstract class IPokemonCryAudioService {
  abstract barHeights: Signal<number[]>;
  
  abstract isPlaying: Signal<boolean>;

  abstract play(url: string): void;

  abstract stop(): void;
}
