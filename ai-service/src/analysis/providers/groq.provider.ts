import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { ILLMProvider } from './llm-provider.interface';
import { Readable, PassThrough } from 'stream';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class GroqProvider implements ILLMProvider {
  private readonly logger = new Logger(GroqProvider.name);
  private readonly apiKey: string;
  private readonly apiUrl = 'https://api.groq.com/openai/v1/chat/completions';

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
  ) {
    this.apiKey = this.configService.get<string>('GROQ_API_KEY') || '';
    if (!this.apiKey) {
      this.logger.warn('GROQ_API_KEY is not defined. GroqProvider will not work.');
    }
  }

  async stream(template: string, variables: Record<string, any>, mode: 'text' | 'live' | 'audio'): Promise<AsyncIterable<string> | Readable> {
    let fullPrompt = template;
    for (const [key, value] of Object.entries(variables)) {
      fullPrompt = fullPrompt.split('{' + key + '}').join(String(value));
    }

    return this.getGroqStream(fullPrompt);
  }

  async getGroqStream(prompt: string): Promise<Readable> {
    const passThrough = new PassThrough();
    const startTime = Date.now();
    this.logger.log(`[GROQ] [${startTime}] Requesting Llama-3.1-8b-instant via Axios...`);

    try {
      const response = await firstValueFrom(
        this.httpService.post(
          this.apiUrl,
          {
            model: 'llama-3.1-8b-instant',
            messages: [{ role: 'user', content: prompt }],
            stream: true,
            temperature: 0.7,
            max_tokens: 256,
          },
          {
            headers: {
              'Authorization': `Bearer ${this.apiKey}`,
              'Content-Type': 'application/json',
            },
            responseType: 'stream',
          },
        ),
      );

      const stream = response.data;
      let firstToken = true;

      stream.on('data', (chunk: Buffer) => {
        const payload = chunk.toString();
        const lines = payload.split('\n');

        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine || trimmedLine === 'data: [DONE]') continue;

          if (trimmedLine.startsWith('data: ')) {
            const data = trimmedLine.slice(6);
            try {
              const json = JSON.parse(data);
              const content = json.choices[0]?.delta?.content;
              if (content) {
                if (firstToken) {
                  this.logger.log(`[GROQ] [${Date.now()}] First token received in ${Date.now() - startTime}ms`);
                  firstToken = false;
                }
                passThrough.write(content);
              }
            } catch (e) {
              this.logger.error('Failed to parse Groq stream chunk:', e);}
          }
        }
      });

      stream.on('end', () => {
        passThrough.end();
        this.logger.log(`[GROQ] [${Date.now()}] Stream finished. Total time: ${Date.now() - startTime}ms`);
      });

      stream.on('error', (err: Error) => {
        this.logger.error('Axios Stream Error:', err);
        passThrough.destroy(err);
      });

    } catch (error) {
      this.logger.error('Failed to initiate Groq stream:', error);
      throw error;
    }

    return passThrough;
  }
}
