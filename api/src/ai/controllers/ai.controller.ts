import { Controller, Post, Body, Inject, StreamableFile, UseGuards, Request } from '@nestjs/common';
import { AnalyzePokemonDto } from '../dtos/analyze-pokemon.dto';
import { IAIService } from '../services/ai.service.interface';
import { AI_SERVICE_TOKEN } from '../../common/constants/repository.constants';
import { AuthGuard } from '../../auth/guards/auth.guard';

@Controller('ai')
@UseGuards(AuthGuard)
export class AIController {
    constructor(
        @Inject(AI_SERVICE_TOKEN)
        private readonly aiService: IAIService
    ) {}

    @Post('analyze')
    async analyze(
        @Body() dto: AnalyzePokemonDto,
        @Request() req: { user: { id: string } }
    ): Promise<StreamableFile> {
        const stream = await this.aiService.analyzePokemon(
            req.user.id,
            dto.name, 
            dto.responseMode,
            dto.ttsProvider,
            dto.ttsMode
        );
        return new StreamableFile(stream);
    }
}
