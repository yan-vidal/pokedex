import { Readable } from 'stream';

export interface ILLMProvider {
  stream(template: string, variables: Record<string, any>, mode: 'text' | 'live' | 'audio'): Promise<AsyncIterable<string> | Readable>;
}
