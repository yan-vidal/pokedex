export interface IPokemonAnalysisRequest {
  pokemonName: string;
  stats: {
    name: string;
    value: number;
  }[];
  types: string[];
  descriptions: string[];
  responseMode: 'text' | 'live' | 'audio';
  ttsProvider?: 'elevenlabs' | 'openai' | 'gemini';
  ttsMode?: 'fast' | 'quality';
  userApiKey?: string;
}

export interface IPokemonAnalysisResponse {
  analysis: string;
}

export interface IPokemonAnalysisChunk {
  text: string;
  isComplete?: boolean;
}

export interface IAnalysisEvent {
  type: 'chunk' | 'error' | 'done';
  data?: ArrayBuffer | string;
  message?: string;
}
