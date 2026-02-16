import { Subject } from 'rxjs';

export abstract class IPokedexInteractionService {
  abstract readonly shellDoubleClick$: Subject<void>;
}
