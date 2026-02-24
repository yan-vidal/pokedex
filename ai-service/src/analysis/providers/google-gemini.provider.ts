import { Injectable } from '@nestjs/common';
import { GoogleGenAI, Modality } from '@google/genai';
import { ITTSProvider } from './tts-provider.interface';
import { ILiveProvider } from './live-provider.interface';
import { PassThrough } from 'stream';

@Injectable()
export class GoogleGeminiProvider implements ITTSProvider, ILiveProvider {
  // Constants for WAV header detection and removal
  private readonly RIFF_HEADER = 0x52494646; // "RIFF" in ASCII (Big Endian)
  private readonly WAV_HEADER_SIZE = 44;

  constructor() {}

  /**
   * ITTSProvider Implementation: Static TTS using User's API Key
   */
  async streamAudio(text: string, stream: PassThrough, apiKey: string): Promise<void> {
    const startTime = Date.now();
    console.log(`[GEMINI-TTS] [${startTime}] Synthesizing: "${text.substring(0, 30)}..."`);
    
    try {
      const nativeAI = new GoogleGenAI({ apiKey });
      const result = await nativeAI.models.generateContentStream({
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
          
          /**
           * Gemini returns a WAV container for each segment. 
           * We detect the "RIFF" header and remove the first 44 bytes (Standard WAV Header)
           * to pipe raw PCM data into our stream.
           */
          if (firstChunk && audioBuffer.length > this.WAV_HEADER_SIZE && audioBuffer.readInt32BE(0) === this.RIFF_HEADER) {
            audioBuffer = audioBuffer.subarray(this.WAV_HEADER_SIZE);
            firstChunk = false;
          }
          
          stream.write(audioBuffer);
        }
      }
      console.log(`[GEMINI-TTS] [${Date.now()}] Segment complete in ${Date.now() - startTime}ms`);
    } catch (error) {
      console.error('Gemini TTS Error:', error);
      throw error;
    }
  }

  /**
   * ILiveProvider Implementation: Orchestrates a Live Media session
   */
  async streamLive(prompt: string, apiKey: string): Promise<PassThrough> {
    const passThrough = new PassThrough({ highWaterMark: 1024 });
    const startTime = Date.now();
    console.log(`[GEMINI-LIVE] [${startTime}] Connecting Live Stream...`);
    
    try {
      const nativeAI = new GoogleGenAI({ apiKey });
      let firstChunkSent = false;
      const session = await nativeAI.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: `Você é uma Pokédex ultrarrápida. Analise estes dados e fale em português brasileiro imediatamente de forma breve: ${prompt}`,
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
