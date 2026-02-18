import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { AIController } from './controllers/ai.controller';
import { AIService } from './services/ai.service';
import { HttpAIRepository } from './repositories/http/http-ai.repository';
import { AI_SERVICE_TOKEN, AI_REPOSITORY_TOKEN } from '../common/constants/repository.constants';
import { PokemonModule } from '../pokemon/pokemon.module';

@Module({
    imports: [
        HttpModule,
        PokemonModule
    ],
    controllers: [AIController],
    providers: [
        {
            provide: AI_REPOSITORY_TOKEN,
            useClass: HttpAIRepository,
        },
        {
            provide: AI_SERVICE_TOKEN,
            useClass: AIService,
        }
    ],
    exports: [AI_SERVICE_TOKEN]
})
export class AIModule {}
