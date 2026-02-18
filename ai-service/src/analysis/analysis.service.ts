import { Injectable, Inject, InternalServerErrorException } from '@nestjs/common';
import { IPokemonAnalysisRequest } from '@shared';
import { IAnalysisService } from './interfaces/analysis.service.interface';
import { ILLMProvider } from './providers/llm-provider.interface';
import { LLM_PROVIDER_TOKEN } from '../common/constants/analysis.constants';
import { Readable } from 'stream';

@Injectable()
export class AnalysisService implements IAnalysisService {
  constructor(
    @Inject(LLM_PROVIDER_TOKEN)
    private readonly llmProvider: ILLMProvider
  ) {}

  async generatePokedexEntry(data: IPokemonAnalysisRequest): Promise<AsyncIterable<string> | Readable> {
    try {
      const template = `
        Você é uma Pokédex. Analise e fale em português brasileiro.
        Seja breve (máximo 2 frases).
        Pokémon: {name}
        Tipos: {types}
        Status: {stats}
        Descrição: {descriptions}
      `;

      const statsString = data.stats.map(s => s.name + ': ' + s.value).join(', ');
      const typesString = data.types.join(', ');
      const descriptionsString = data.descriptions.join(' ');

      return await this.llmProvider.stream(template, {
        name: data.pokemonName,
        types: typesString,
        stats: statsString,
        descriptions: descriptionsString,
      }, data.responseMode || 'text');
    } catch (error) {
      console.error('Error in AnalysisService Stream:', error);
      throw new InternalServerErrorException('Failed to generate Pokemon analysis');
    }
  }
}
