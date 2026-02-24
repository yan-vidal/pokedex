import { Injectable, Inject, InternalServerErrorException } from '@nestjs/common';
import { IPokemonAnalysisRequest } from '@shared';
import { IAnalysisService } from './interfaces/analysis.service.interface';
import { ILLMProvider } from './providers/llm-provider.interface';
import { ITTSProvider } from './providers/tts-provider.interface';
import { ILiveProvider } from './providers/live-provider.interface';
import { GROQ_PROVIDER_TOKEN, GEMINI_PROVIDER_TOKEN, OPENAI_PROVIDER_TOKEN, ELEVEN_LABS_PROVIDER_TOKEN } from '../common/constants/analysis.constants';
import { Readable, PassThrough } from 'stream';

@Injectable()
export class AnalysisService implements IAnalysisService {
  constructor(
    @Inject(GROQ_PROVIDER_TOKEN)
    private readonly groqProvider: ILLMProvider,
    @Inject(GEMINI_PROVIDER_TOKEN)
    private readonly geminiProvider: ITTSProvider & ILiveProvider,
    @Inject(OPENAI_PROVIDER_TOKEN)
    private readonly openaiProvider: ITTSProvider,
    @Inject(ELEVEN_LABS_PROVIDER_TOKEN)
    private readonly elevenLabsProvider: ITTSProvider
  ) {}

  async generatePokedexEntry(data: IPokemonAnalysisRequest): Promise<AsyncIterable<string> | Readable> {
    try {
      const cleanTexts = [...new Set(
        data.descriptions.map(d => 
          d.replace(/[\n\f]/g, ' ')
           .replace(/\//g, ' ')
           .trim()
        )
      )];

      const shuffled = cleanTexts.sort(() => 0.5 - Math.random());
      const selectedLore = shuffled.slice(0, 3).join(' ');
      const statsString = data.stats.map(s => `${s.name}: ${s.value}`).join(', ');

      const prompt = `
        You are a Pokedex AI Voice Assistant from the Pokemon world. 
        Your task is to convert the following data into a concise spoken entry.

        OUTPUT RULES:
        1. Language: MUST be Portuguese (Brazil).
        2. Format: Max 3 SHORT, simple sentences.
        3. Punctuation: STRICTLY NO COMMAS (,). Use periods (.) for all pauses.
        4. Tone: Informative and interesting. Like a high-tech Pokedex.
        5. Content: Combine Lore, Type and Stats. Do not read raw numbers; interpret them.
        6. NO filler text. Start directly with the Pokemon name.

        EXAMPLE:
        Input: { Name: Bulbasaur, Type: Grass, Stats: speed: 45, Lore: A strange seed was planted on its back at birth. }
        Output: Bulbasaur é um Pokémon do tipo Grama. Ele possui uma semente estranha em suas costas desde o nascimento. Ele é conhecido por sua paciência em batalha.

        REAL DATA TO PROCESS:
        - Name: ${data.pokemonName}
        - Types: ${data.types.join(', ')}
        - Stats: ${statsString}
        - Lore: ${selectedLore}
      `;

      console.log('--- GENERATING PROMPT ---');
      console.log(prompt);
      console.log('-------------------------');

      if (data.responseMode === 'live') {
        if (!data.userApiKey) throw new Error('User API Key is required for live mode');
        return this.geminiProvider.streamLive(prompt, data.userApiKey);
      }

      if (data.responseMode === 'audio') {
        const providerName = data.ttsProvider || 'elevenlabs';
        const ttsMode = data.ttsMode || 'quality';
        
        if (!data.userApiKey) throw new Error('User API Key is required for audio mode');

        let provider: ITTSProvider;
        if (providerName === 'openai') provider = this.openaiProvider;
        else if (providerName === 'gemini') provider = this.geminiProvider;
        else provider = this.elevenLabsProvider;

        if (ttsMode === 'fast') {
          return this.orchestrateParallelTextAndAudio(prompt, provider, data.userApiKey);
        } else {
          return this.orchestrateSingleBlockTextAndAudio(prompt, provider, data.userApiKey);
        }
      }

      return this.groqProvider.streamText(prompt);
    } catch (error) {
      console.error('Error in AnalysisService Orchestration:', error);
      throw new InternalServerErrorException(this.normalizeError(error));
    }
  }

  private normalizeError(error: unknown): string {
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    if (errorMessage.includes('API key not valid') || errorMessage.includes('400') || errorMessage.includes('API_KEY_INVALID')) {
      return 'Your API key for the selected provider appears to be invalid. Please check your secret settings.';
    }
    
    if (errorMessage.includes('quota') || errorMessage.includes('429')) {
      return 'API quota exceeded for the selected provider. Please try again later.';
    }

    return errorMessage;
  }

  /**
   * Strategy: Single Block
   */
  private async orchestrateSingleBlockTextAndAudio(prompt: string, ttsProvider: ITTSProvider, apiKey: string): Promise<Readable> {
    const passThrough = new PassThrough();
    const startTime = Date.now();
    console.log(`[ORCHESTRATOR] [${startTime}] Single Block Pipeline Started`);
    
    try {
      const textStream = await this.groqProvider.streamText(prompt);
      
      (async () => {
        let fullText = '';
        for await (const chunk of textStream as Readable) {
          fullText += String(chunk);
        }

        console.log(`[ORCHESTRATOR] [${Date.now()}] Text generation complete (${fullText.length} chars). Sending to TTS...`);
        await ttsProvider.streamAudio(fullText.trim(), passThrough, apiKey);
        
        passThrough.end();
        console.log(`[ORCHESTRATOR] [${Date.now()}] Single Block finished. Total time: ${Date.now() - startTime}ms`);
      })().catch(err => {
        console.error('Orchestrator error:', err);
        passThrough.destroy(new Error(this.normalizeError(err)));
      });

      return passThrough;
    } catch (error) {
      console.error('Failed to initiate single block orchestration:', error);
      throw new InternalServerErrorException(this.normalizeError(error));
    }
  }

  /**
   * Orchestrates text and TTS in parallel for lowest possible total latency.
   * Sentences are synthesized as they are generated, but streamed in correct order.
   */
  private async orchestrateParallelTextAndAudio(prompt: string, ttsProvider: ITTSProvider, apiKey: string): Promise<Readable> {
    const passThrough = new PassThrough();
    const startTime = Date.now();
    console.log(`[ORCHESTRATOR] [${startTime}] Parallel Pipeline Started`);
    
    try {
      const textStream = await this.groqProvider.streamText(prompt);
      
      (async () => {
        let buffer = '';
        const splitRegex = /([.!?])\s|([.!?]$)/;
        
        const audioPromises: Promise<Buffer>[] = [];
        const sentenceQueue: string[] = [];

        // Function to process a single sentence into a Buffer
        const getAudioBuffer = async (text: string): Promise<Buffer> => {
          const tempStream = new PassThrough();
          const chunks: Buffer[] = [];
          tempStream.on('data', (chunk: Buffer) => chunks.push(chunk));
          
          await ttsProvider.streamAudio(text, tempStream, apiKey);
          
          return Buffer.concat(chunks);
        };

        // 1. Text Generation & TTS Triggering (Parallel)
        const textProcessing = (async () => {
          for await (const chunk of textStream as Readable) {
            const textValue = String(chunk);
            if (!textValue) continue;
            
            buffer += textValue;
            const match = buffer.match(splitRegex);
            
            if (match) {
              const index = match.index! + match[0].length;
              const sentence = buffer.substring(0, index).trim();
              buffer = buffer.substring(index);
              
              if (sentence.length > 5) {
                console.log(`[ORCHESTRATOR] Triggering parallel TTS for: "${sentence.substring(0, 20)}..."`);
                sentenceQueue.push(sentence);
                audioPromises.push(getAudioBuffer(sentence));
              }
            }
          }

          if (buffer.trim()) {
            console.log(`[ORCHESTRATOR] Triggering parallel TTS for final segment: "${buffer.trim().substring(0, 20)}..."`);
            sentenceQueue.push(buffer.trim());
            audioPromises.push(getAudioBuffer(buffer.trim()));
          }
        })();

        // 2. Ordered Consumption
        // We wait for text processing to finish identifying sentences, 
        // but we can start outputting sentence 1 as soon as ITS promise is done.
        
        let processedCount = 0;
        // Small delay to allow at least the first sentence to be identified
        await new Promise(resolve => setTimeout(resolve, 100));

        // Keep checking if we have new promises to resolve and stream
        while (true) {
          if (processedCount < audioPromises.length) {
            const audioBuffer = await audioPromises[processedCount];
            passThrough.write(audioBuffer);
            console.log(`[ORCHESTRATOR] Sent ordered audio for sentence #${processedCount + 1}`);
            processedCount++;
          } else {
            // Check if text processing is complete
            const isTextDone = await Promise.race([
              textProcessing.then(() => true),
              new Promise(resolve => setTimeout(() => resolve(false), 50))
            ]);
            
            if (isTextDone && processedCount >= audioPromises.length) break;
          }
        }
        
        passThrough.end();
        console.log(`[ORCHESTRATOR] [${Date.now()}] Parallel Pipeline finished. Total time: ${Date.now() - startTime}ms`);
      })().catch(err => {
        console.error('Orchestrator parallel error:', err);
        passThrough.destroy(new Error(this.normalizeError(err)));
      });

      return passThrough;
    } catch (error) {
      console.error('Failed to initiate parallel orchestration:', error);
      throw new InternalServerErrorException(this.normalizeError(error));
    }
  }
}
