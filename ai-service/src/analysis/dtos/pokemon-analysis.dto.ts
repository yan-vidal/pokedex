import { IsString, IsArray, ValidateNested, IsNotEmpty, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { IPokemonAnalysisRequest } from '@shared';

class PokemonStatDto {
  @IsString()
  name!: string;

  @IsNotEmpty()
  value!: number;
}

export class PokemonAnalysisDto implements IPokemonAnalysisRequest {
  @IsString()
  @IsNotEmpty()
  pokemonName!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PokemonStatDto)
  stats!: PokemonStatDto[];

  @IsArray()
  @IsString({ each: true })
  types!: string[];

  @IsArray()
  @IsString({ each: true })
  descriptions!: string[];

  @IsString()
  @IsNotEmpty()
  responseMode!: 'text' | 'live' | 'audio';

  @IsString()
  @IsOptional()
  ttsProvider?: 'elevenlabs' | 'openai' | 'gemini';

  @IsString()
  @IsOptional()
  ttsMode?: 'fast' | 'quality';
}
