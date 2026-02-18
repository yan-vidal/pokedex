import { IPokemonAnalysisRequest } from '@shared';
import { Readable } from 'stream';

export interface IAIRepository {
    getAnalysisStream(data: IPokemonAnalysisRequest): Promise<Readable>;
}
