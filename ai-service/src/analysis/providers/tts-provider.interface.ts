import { PassThrough } from 'stream';

export interface ITTSProvider {
  /**
   * Streams audio synthesis from text
   * @param text The text to synthesize
   * @param targetStream The "pipe" (PassThrough) to write the audio chunks to
   * @param apiKey The user's API key (required for audio mode)
   */
  streamAudio(text: string, targetStream: PassThrough, apiKey: string): Promise<void>;
}
