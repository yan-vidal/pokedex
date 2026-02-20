import { Injectable, Inject, InternalServerErrorException, Logger } from '@nestjs/common';
import { IPokemonAnalysisRequest } from '@shared';
import { IAIService } from './ai.service.interface';
import { PokemonService } from '../../pokemon/pokemon.service';
import { IAIRepository } from '../repositories/ai.repository.interface';
import { AI_REPOSITORY_TOKEN } from '../../common/constants/repository.constants';
import { Readable } from 'stream';

@Injectable()
export class AIService implements IAIService {
    private readonly logger = new Logger(AIService.name);

    constructor(
        @Inject(AI_REPOSITORY_TOKEN)
        private readonly aiRepository: IAIRepository,
        private readonly pokemonService: PokemonService
    ) {}

    async analyzePokemon(
        name: string, 
        mode: 'text' | 'live' | 'audio' = 'text',
        ttsProvider: 'elevenlabs' | 'openai' | 'gemini' = 'openai',
        ttsMode: 'quality' | 'fast' = 'quality'
    ): Promise<Readable> {
        const startTime = Date.now();
        try {
            this.logger.log(`[GATEWAY] [${startTime}] Orchestrating analysis for: ${name} (Mode: ${mode}, Provider: ${ttsProvider}, TTSMode: ${ttsMode})`);
            
            const pokemonDetails = await this.pokemonService.get(name);

            const analysisRequest: IPokemonAnalysisRequest = {
                pokemonName: pokemonDetails.name,
                stats: pokemonDetails.stats.map(s => ({
                    name: s.stat.name,
                    value: s.base_stat
                })),
                types: pokemonDetails.types.map(t => t.type.name),
                descriptions: (pokemonDetails.flavor_texts || []),
                responseMode: mode,
                ttsProvider,
                ttsMode
            };

            const result = await this.aiRepository.getAnalysisStream(analysisRequest);
            this.logger.log(`[GATEWAY] [${Date.now()}] Stream established. Latency: ${Date.now() - startTime}ms`);
            return result;
        } catch (error) {
            this.logger.error('Error in AI Analysis Service Orchestration:', error);
            throw new InternalServerErrorException('An error occurred while orchestrating the AI analysis');
        }
    }
}
