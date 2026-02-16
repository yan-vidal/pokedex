import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { IPokedexInteractionService, PokedexSide } from './pokedex-interaction.service.interface';

@Injectable({
  providedIn: 'root'
})
export class PokedexInteractionService implements IPokedexInteractionService {
  public readonly shellDoubleClick$ = new Subject<PokedexSide>();
}
