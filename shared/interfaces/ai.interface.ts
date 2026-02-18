export interface IPokemonAnalysisRequest {
  pokemonName: string;
  stats: {
    name: string;
    value: number;
  }[];
  types: string[];
  descriptions: string[];
  responseMode?: 'text' | 'live' | 'audio';
}

export interface IPokemonAnalysisResponse {
  analysis: string;
}

export interface IPokemonAnalysisChunk {
  text: string;
  isComplete?: boolean;
}
