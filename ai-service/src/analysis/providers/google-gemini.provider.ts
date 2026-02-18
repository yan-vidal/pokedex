import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { GoogleGenAI, Modality } from '@google/genai';
import { ILLMProvider } from './llm-provider.interface';
import { Readable, PassThrough } from 'stream';

@Injectable()
export class GoogleGeminiProvider implements ILLMProvider {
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

  async stream(template: string, variables: Record<string, any>, mode: 'text' | 'live' | 'audio'): Promise<AsyncIterable<string> | Readable> {
    if (mode === 'live') return this.streamLiveAudio(template, variables);
    if (mode === 'audio') return this.generateAnalysisThenTTS(template, variables);

    const promptTemplate = PromptTemplate.fromTemplate(template);
    const chain = promptTemplate.pipe(this.textModel).pipe(new StringOutputParser());
    return await chain.stream(variables);
  }

  private async generateAnalysisThenTTS(template: string, variables: Record<string, any>): Promise<Readable> {
    const startTime = Date.now();
    console.log(`[AI-SERVICE] [${startTime}] Step 1: Generating technical text analysis...`);

    const promptTemplate = PromptTemplate.fromTemplate(template);
    const chain = promptTemplate.pipe(this.textModel).pipe(new StringOutputParser());
    const analysisText = await chain.invoke(variables);

    console.log(`[AI-SERVICE] [${Date.now()}] Step 2: Converting text to high-quality audio...`);
    console.log(`[AI-SERVICE] Text to TTS: ${analysisText}`);

    try {
      const response = await this.nativeAI.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: analysisText }] }],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Charon' },
            },
          },
        },
      });

      const b64Data = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!b64Data) throw new Error('No audio data received from Gemini TTS');

      console.log(`[AI-SERVICE] [${Date.now()}] TTS Audio generated! Total Latency: ${Date.now() - startTime}ms`);
      return Readable.from(Buffer.from(b64Data, 'base64'));
    } catch (error) {
      console.error('Gemini TTS Error:', error);
      throw error;
    }
  }

  private async streamLiveAudio(template: string, variables: Record<string, any>): Promise<PassThrough> {
    const passThrough = new PassThrough({ highWaterMark: 1024 });
    const startTime = Date.now();
    console.log(`[AI-SERVICE] [${startTime}] Connecting to Gemini Live WebSocket...`);
    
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
                    console.log(`[AI-SERVICE] [${Date.now()}] First audio chunk received from Google! Latency: ${Date.now() - startTime}ms`);
                    firstChunkSent = true;
                  }
                  passThrough.write(Buffer.from(part.inlineData.data, 'base64'));
                }
              }
            }
            if (message.serverContent?.turnComplete) {
              console.log(`[AI-SERVICE] [${Date.now()}] Turn complete.`);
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

      console.log(`[AI-SERVICE] [${Date.now()}] WebSocket connected. Triggering talk...`);
      session.sendClientContent({ turns: ["Descreva."], turnComplete: true });
      return passThrough;
    } catch (error) {
      console.error('Failed to connect to Gemini Live:', error);
      throw error;
    }
  }
}
