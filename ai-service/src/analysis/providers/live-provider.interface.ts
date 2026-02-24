import { PassThrough } from 'stream';

export interface ILiveProvider {
  /**
   * Streams native live media (audio/video) using a prompt and API key
   */
  streamLive(prompt: string, apiKey: string): Promise<PassThrough>;
}
