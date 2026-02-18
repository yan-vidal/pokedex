import { Controller, Post, Body, Inject, StreamableFile, Res } from '@nestjs/common';
import { Response } from 'express';
import { Readable } from 'stream';
import { IPokemonAnalysisRequest } from '@shared';
import { IAnalysisService } from './interfaces/analysis.service.interface';
import { ANALYSIS_SERVICE_TOKEN } from '../common/constants/analysis.constants';

@Controller('analysis')
export class AnalysisController {
  constructor(
    @Inject(ANALYSIS_SERVICE_TOKEN)
    private readonly analysisService: IAnalysisService
  ) {}

  @Post('pokemon')
  async analyzePokemon(@Body() data: IPokemonAnalysisRequest, @Res({ passthrough: true }) res: Response): Promise<StreamableFile> {
    try {
      const result = await this.analysisService.generatePokedexEntry(data);
      
      if (data.responseMode === 'live') {
        res.set({
          'Content-Type': 'audio/pcm;rate=24000',
          'Transfer-Encoding': 'chunked',
        });
        return new StreamableFile(result as Readable);
      }

      if (data.responseMode === 'audio') {
        res.set({
          'Content-Type': 'audio/wav',
        });
        return new StreamableFile(result as Readable);
      }

      const iterable = result as AsyncIterable<string>;
      return new StreamableFile(Readable.from(iterable));
    } catch (error) {
      console.error('Error in AnalysisController Stream:', error);
      throw error;
    }
  }
}
