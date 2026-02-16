import { Subject } from 'rxjs';

export type PokedexSide = 'left' | 'right';

export abstract class IPokedexInteractionService {
  abstract readonly shellDoubleClick$: Subject<PokedexSide>;
}
