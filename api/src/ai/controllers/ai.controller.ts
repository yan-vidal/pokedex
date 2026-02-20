import { Controller, Post, Body, Inject, StreamableFile } from '@nestjs/common';
import { AnalyzePokemonDto } from '../dtos/analyze-pokemon.dto';
import { IAIService } from '../services/ai.service.interface';
import { AI_SERVICE_TOKEN } from '../../common/constants/repository.constants';

@Controller('ai')
export class AIController {
    constructor(
        @Inject(AI_SERVICE_TOKEN)
        private readonly aiService: IAIService
    ) {}

    @Post('analyze')
    async analyze(@Body() dto: AnalyzePokemonDto): Promise<StreamableFile> {
        const stream = await this.aiService.analyzePokemon(
            dto.name, 
            dto.responseMode,
            dto.ttsProvider,
            dto.ttsMode
        );
        return new StreamableFile(stream);
    }
}
