import { IsString, IsArray, ValidateNested, IsNotEmpty } from 'class-validator';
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
}
