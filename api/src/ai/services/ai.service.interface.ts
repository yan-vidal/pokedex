import { Readable } from 'stream';

export interface IAIService {
    analyzePokemon(
        name: string, 
        mode?: 'text' | 'live' | 'audio',
        ttsProvider?: 'elevenlabs' | 'openai' | 'gemini',
        ttsMode?: 'quality' | 'fast'
    ): Promise<Readable>;
}
