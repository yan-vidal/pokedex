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
}

export interface IPokemonAnalysisResponse {
  analysis: string;
}

export interface IPokemonAnalysisChunk {
  text: string;
  isComplete?: boolean;
}
