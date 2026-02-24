import { Subject } from 'rxjs';

export type PokedexSide = 'left' | 'right';

export abstract class IPokedexInteractionService {
  abstract readonly shellDoubleClick$: Subject<PokedexSide>;
  abstract readonly isThinking: () => boolean;
  abstract readonly isSpeaking: () => boolean;
  abstract readonly audioVolume: () => number;
  abstract readonly errorMessage: () => string | null;
  abstract setThinking(state: boolean): void;
  abstract setSpeaking(state: boolean): void;
  abstract setVolume(volume: number): void;
  abstract setErrorMessage(message: string | null): void;
}
