import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ITTSProvider } from './tts-provider.interface';
import { PassThrough } from 'stream';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class OpenAIProvider implements ITTSProvider {
  private readonly logger = new Logger(OpenAIProvider.name);
  private readonly apiUrl = 'https://api.openai.com/v1/audio/speech';

  constructor(
    private readonly httpService: HttpService,
  ) {}

  /**
   * Streams audio synthesis from OpenAI
   */
  async streamAudio(text: string, targetStream: PassThrough, apiKey: string): Promise<void> {
    const startTime = Date.now();
    this.logger.log(`[OPENAI-TTS] [${startTime}] Synthesizing with tts-1: "${text.substring(0, 30)}..."`);

    try {
      const response = await firstValueFrom(
        this.httpService.post(
          this.apiUrl,
          {
            model: 'gpt-4o-mini-tts',
            input: text,
            voice: 'ash',
            response_format: 'pcm',
            speed: 1.4,
          },
          {
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
            responseType: 'stream',
          },
        ),
      );

      const stream = response.data;
      let firstChunk = true;

      stream.on('data', (chunk: Buffer) => {
        if (firstChunk) {
          this.logger.log(`[OPENAI-TTS] [${Date.now()}] First audio chunk received in ${Date.now() - startTime}ms`);
          firstChunk = false;
        }
        targetStream.write(chunk);
      });

      return new Promise((resolve, reject) => {
        stream.on('end', () => {
          this.logger.log(`[OPENAI-TTS] [${Date.now()}] Done in ${Date.now() - startTime}ms`);
          resolve();
        });
        stream.on('error', (err: Error) => {
          this.logger.error('OpenAI TTS Stream Error:', err);
          reject(err);
        });
      });

    } catch (error) {
      this.logger.error('Failed to initiate OpenAI TTS:', error);
      throw error;
    }
  }
}
