import { Signal } from '@angular/core';

export abstract class ICryAudioService {
  abstract barHeights: Signal<number[]>;
  abstract isPlaying: Signal<boolean>;
  abstract isVibrating: Signal<boolean>;
  abstract play(url: string): void;
  abstract stop(): void;
}
