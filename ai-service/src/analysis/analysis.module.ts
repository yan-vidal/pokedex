import { Module } from '@nestjs/common';
import { AnalysisController } from './analysis.controller';
import { AnalysisService } from './analysis.service';
import { GoogleGeminiProvider } from './providers/google-gemini.provider';
import { GroqProvider } from './providers/groq.provider';
import { OpenAIProvider } from './providers/openai.provider';
import { ElevenLabsProvider } from './providers/elevenlabs.provider';
import { ANALYSIS_SERVICE_TOKEN, GROQ_PROVIDER_TOKEN, GEMINI_PROVIDER_TOKEN, OPENAI_PROVIDER_TOKEN, ELEVEN_LABS_PROVIDER_TOKEN } from '../common/constants/analysis.constants';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [HttpModule],
  controllers: [AnalysisController],
  providers: [
    {
      provide: GEMINI_PROVIDER_TOKEN,
      useClass: GoogleGeminiProvider,
    },
    {
      provide: GROQ_PROVIDER_TOKEN,
      useClass: GroqProvider,
    },
    {
      provide: OPENAI_PROVIDER_TOKEN,
      useClass: OpenAIProvider,
    },
    {
      provide: ELEVEN_LABS_PROVIDER_TOKEN,
      useClass: ElevenLabsProvider,
    },
    {
      provide: ANALYSIS_SERVICE_TOKEN,
      useClass: AnalysisService,
    },
  ],
  exports: [ANALYSIS_SERVICE_TOKEN],
})
export class AnalysisModule {}
