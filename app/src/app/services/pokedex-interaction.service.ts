import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class PokedexInteractionService {
  public readonly shellDoubleClick$ = new Subject<void>();
}
