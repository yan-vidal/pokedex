import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { GoogleGenAI, Modality } from '@google/genai';
import { ILLMProvider } from './llm-provider.interface';
import { ITTSProvider } from './tts-provider.interface';
import { Readable, PassThrough } from 'stream';

@Injectable()
export class GoogleGeminiProvider implements ILLMProvider, ITTSProvider {
  private textModel: ChatGoogleGenerativeAI;
  private nativeAI: GoogleGenAI;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('GOOGLE_API_KEY');
    if (!apiKey) throw new Error('GOOGLE_API_KEY is not defined');

    this.textModel = new ChatGoogleGenerativeAI({
      apiKey: apiKey,
      modelName: 'gemini-2.5-flash-lite',
      maxOutputTokens: 256,
      temperature: 0.7,
    });

    this.nativeAI = new GoogleGenAI({ apiKey });
  }

  /**
   * ILLMProvider Implementation (Fallback or direct text mode)
   */
  async stream(template: string, variables: Record<string, any>, mode: 'text' | 'live' | 'audio'): Promise<AsyncIterable<string> | Readable> {
    if (mode === 'live') return this.streamLiveAudio(template, variables);

    const promptTemplate = PromptTemplate.fromTemplate(template);
    const chain = promptTemplate.pipe(this.textModel).pipe(new StringOutputParser());
    return await chain.stream(variables);
  }

  /**
   * ITTSProvider Implementation
   * Converts a string of text into PCM audio chunks
   */
  async generateAudioStream(text: string, stream: PassThrough): Promise<void> {
    const startTime = Date.now();
    console.log(`[GEMINI-TTS] [${startTime}] Synthesizing: "${text.substring(0, 30)}..."`);
    
    try {
      const result = await this.nativeAI.models.generateContentStream({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Charon' },
            },
          },
        },
      });

      let firstChunk = true;
      for await (const chunk of result) {
        const b64Data = chunk.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (b64Data) {
          let audioBuffer = Buffer.from(b64Data, 'base64');
          
          // Remove WAV header only on the first chunk of the segment
          if (firstChunk && audioBuffer.length > 44 && audioBuffer.readInt32BE(0) === 0x52494646) {
            audioBuffer = audioBuffer.subarray(44);
            firstChunk = false;
          }
          
          stream.write(audioBuffer);
        }
      }
      console.log(`[GEMINI-TTS] [${Date.now()}] Segment complete in ${Date.now() - startTime}ms`);
    } catch (error) {
      console.error('Gemini TTS Error:', error);
    }
  }

  private async streamLiveAudio(template: string, variables: Record<string, any>): Promise<PassThrough> {
    const passThrough = new PassThrough({ highWaterMark: 1024 });
    const startTime = Date.now();
    console.log(`[GEMINI-LIVE] [${startTime}] Connecting to WebSocket...`);
    
    let fullContext = template;
    for (const [key, value] of Object.entries(variables)) {
      const searchKey = '{' + key + '}';
      fullContext = fullContext.split(searchKey).join(String(value));
    }

    try {
      let firstChunkSent = false;
      const session = await this.nativeAI.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: `Você é uma Pokédex ultrarrápida. Analise estes dados e fale em português brasileiro imediatamente de forma breve: ${fullContext}`,
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } }
          }
        },
        callbacks: {
          onmessage: (message) => {
            if (message.serverContent?.modelTurn?.parts) {
              for (const part of message.serverContent.modelTurn.parts) {
                if (part.inlineData?.data) {
                  if (!firstChunkSent) {
                    console.log(`[GEMINI-LIVE] [${Date.now()}] First audio received! Latency: ${Date.now() - startTime}ms`);
                    firstChunkSent = true;
                  }
                  passThrough.write(Buffer.from(part.inlineData.data, 'base64'));
                }
              }
            }
            if (message.serverContent?.turnComplete) {
              passThrough.end();
            }
          },
          onerror: (e) => {
            console.error('Gemini Live Error:', e);
            passThrough.destroy(new Error('Gemini Live Error'));
          },
          onclose: () => passThrough.end(),
        },
      });

      session.sendClientContent({ turns: ["Descreva."], turnComplete: true });
      return passThrough;
    } catch (error) {
      console.error('Failed to connect to Gemini Live:', error);
      throw error;
    }
  }
}
