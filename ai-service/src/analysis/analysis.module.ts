import { Module } from '@nestjs/common';
import { AnalysisController } from './analysis.controller';
import { AnalysisService } from './analysis.service';
import { GoogleGeminiProvider } from './providers/google-gemini.provider';
import { ANALYSIS_SERVICE_TOKEN, LLM_PROVIDER_TOKEN } from '../common/constants/analysis.constants';

@Module({
  controllers: [AnalysisController],
  providers: [
    {
      provide: LLM_PROVIDER_TOKEN,
      useClass: GoogleGeminiProvider,
    },
    {
      provide: ANALYSIS_SERVICE_TOKEN,
      useClass: AnalysisService,
    },
  ],
  exports: [ANALYSIS_SERVICE_TOKEN],
})
export class AnalysisModule {}
