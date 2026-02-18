import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { ITTSProvider } from './tts-provider.interface';
import { PassThrough } from 'stream';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class ElevenLabsProvider implements ITTSProvider {
  private readonly logger = new Logger(ElevenLabsProvider.name);
  private readonly apiKey: string;
  // Default voice ID (Bella), clear and fast.
  private readonly voiceId = 'EXAVITQu4vr4xnSDxMaL'; 
  private readonly apiUrl = `https://api.elevenlabs.io/v1/text-to-speech/${this.voiceId}/stream`;

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
  ) {
    this.apiKey = this.configService.get<string>('ELEVEN_LABS_API_KEY') || '';
  }

  async generateAudioStream(text: string, targetStream: PassThrough): Promise<void> {
    const startTime = Date.now();
    this.logger.log(`[ELEVENLABS-TTS] [${startTime}] Synthesizing with flash-v2.5: "${text.substring(0, 30)}..."`);

    try {
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.apiUrl}?output_format=pcm_24000`,
          {
            text: text,
            model_id: 'eleven_flash_v2_5',
            voice_settings: {
              stability: 0.5,
              similarity_boost: 0.5,
            },
          },
          {
            headers: {
              'xi-api-key': this.apiKey,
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
          this.logger.log(`[ELEVENLABS-TTS] [${Date.now()}] First audio chunk received in ${Date.now() - startTime}ms`);
          firstChunk = false;
        }
        targetStream.write(chunk);
      });

      return new Promise((resolve, reject) => {
        stream.on('end', () => {
          this.logger.log(`[ELEVENLABS-TTS] [${Date.now()}] Done in ${Date.now() - startTime}ms`);
          resolve();
        });
        stream.on('error', (err: Error) => {
          this.logger.error('ElevenLabs Stream Error:', err);
          reject(err);
        });
      });

    } catch (error: any) {
      this.logger.error(`Failed to initiate ElevenLabs TTS: ${error.message}`);
      throw error;
    }
  }
}
