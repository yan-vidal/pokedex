import { PassThrough } from 'stream';

export interface ITTSProvider {
  generateAudioStream(text: string, targetStream: PassThrough): Promise<void>;
}
