import { Observable } from 'rxjs';
import { IPokemonList, IPokemonDetails } from '@shared/interfaces/pokemon.interface';

export abstract class IPokemonService {
  abstract getPokemons(limit?: number, offset?: number, search?: string): Observable<IPokemonList>;
  abstract getPokemonDetails(nameOrId: string): Observable<IPokemonDetails>;
}
