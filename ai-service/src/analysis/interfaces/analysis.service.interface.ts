import { IPokemonAnalysisRequest } from '@shared';

export interface IAnalysisService {
  generatePokedexEntry(data: IPokemonAnalysisRequest): Promise<AsyncIterable<string>>;
}
