import { Controller, Get, Param, Query } from '@nestjs/common';
import { PokemonService } from './pokemon.service';
import { GetPokemonsDto } from './dtos/pokemon.dto';
import { Public } from '../auth/decorators/public.decorator';

@Controller('pokemon')
export class PokemonController {
  constructor(private readonly pokemonService: PokemonService) {}

  @Public()
  @Get()
  async findAll(@Query() query: GetPokemonsDto) {
    return await this.pokemonService.list(query);
  }

  @Public()
  @Get(':name')
  async findOne(@Param('name') name: string) {
    return await this.pokemonService.get(name);
  }
}
