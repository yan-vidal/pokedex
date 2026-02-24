import { Injectable, Inject, Logger } from '@nestjs/common';
import { IPokemonAnalysisRequest } from '@shared';
import { IAIService } from './ai.service.interface';
import { PokemonService } from '../../pokemon/pokemon.service';
import { IAIRepository } from '../repositories/ai.repository.interface';
import { IUserSecretService } from '../../users/secrets/services/user-secret.service.interface';
import { 
    AI_REPOSITORY_TOKEN, 
    USER_SECRET_SERVICE_TOKEN 
} from '../../common/constants/repository.constants';
import { Readable } from 'stream';

@Injectable()
export class AIService implements IAIService {
    private readonly logger = new Logger(AIService.name);

    constructor(
        @Inject(AI_REPOSITORY_TOKEN)
        private readonly aiRepository: IAIRepository,
        @Inject(USER_SECRET_SERVICE_TOKEN)
        private readonly userSecretService: IUserSecretService,
        private readonly pokemonService: PokemonService
    ) {}

    async analyzePokemon(
        userId: string | undefined,
        name: string, 
        mode: 'text' | 'live' | 'audio' = 'text',
        ttsProvider: 'elevenlabs' | 'openai' | 'gemini' = 'openai',
        ttsMode: 'quality' | 'fast' = 'quality'
    ): Promise<Readable> {
        const startTime = Date.now();
        try {
            this.logger.log(`[GATEWAY] [${startTime}] Orchestrating analysis for: ${name} (User: ${userId}, Mode: ${mode}, Provider: ${ttsProvider}, TTSMode: ${ttsMode})`);
            
            const pokemonDetails = await this.pokemonService.get(name);

            // Fetch user's API Key ONLY for audio/live modes and if user is logged in
            // Text mode (Groq) continues to use the system's global environment key
            let userApiKey: string | undefined;
            if (mode !== 'text' && userId) {
                this.logger.log(`[GATEWAY] Fetching user key for TTS provider: ${ttsProvider}`);
                userApiKey = await this.userSecretService.getSecret(userId, ttsProvider);
            }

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
                ttsMode,
                userApiKey // This will be the user's OpenAI, ElevenLabs or Gemini key
            };

            const result = await this.aiRepository.getAnalysisStream(analysisRequest);
            this.logger.log(`[GATEWAY] [${Date.now()}] Stream established. Latency: ${Date.now() - startTime}ms`);
            return result;
        } catch (error) {
            this.logger.error('Error in AI Analysis Service Orchestration:', error);
            throw error; // Propagate ForbiddenException (403) or others
        }
    }
}
