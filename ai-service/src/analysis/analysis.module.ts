import { Module } from '@nestjs/common';
import { AnalysisController } from './analysis.controller';
import { AnalysisService } from './analysis.service';
import { GoogleGeminiProvider } from './providers/google-gemini.provider';
import { GroqProvider } from './providers/groq.provider';
import { OpenAIProvider } from './providers/openai.provider';
import { ElevenLabsProvider } from './providers/elevenlabs.provider';
import { ANALYSIS_SERVICE_TOKEN, GROQ_PROVIDER_TOKEN, GEMINI_PROVIDER_TOKEN, OPENAI_PROVIDER_TOKEN, ELEVEN_LABS_PROVIDER_TOKEN } from '../common/constants/analysis.constants';
import { HttpModule } from '@nestjs/axios';
import * as Agent from 'agentkeepalive';

const HttpsAgent = Agent.HttpsAgent;

@Module({
  imports: [
    HttpModule.register({
      timeout: 15000,
      maxRedirects: 5,
      httpsAgent: new HttpsAgent({
        maxSockets: 100,
        maxFreeSockets: 10,
        timeout: 60000,
        freeSocketTimeout: 30000,
      }),
    }),
  ],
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
