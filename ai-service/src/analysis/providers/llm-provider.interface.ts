import { Readable } from 'stream';

export interface ILLMProvider {
  /**
   * Streams text completion from the LLM
   * @param prompt The prompt to send (already formatted)
   * @param apiKey Optional user-provided API key
   */
  streamText(
    prompt: string, 
    apiKey?: string
  ): Promise<AsyncIterable<string> | Readable>;
}
