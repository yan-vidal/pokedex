import { Readable } from 'stream';

export interface IAIService {
    analyzePokemon(name: string, mode?: 'text' | 'live' | 'audio'): Promise<Readable>;
}
