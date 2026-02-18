import { Injectable, InternalServerErrorException, NotFoundException, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { IPokemonRepository } from '../pokemon.repository.interface';
import { IPokemonList, IPokemonDetails, IPokemon } from '@shared';
import { ICacheService } from '../../../common/cache/cache.service.interface';

@Injectable()
export class PokeApiRepository implements IPokemonRepository, OnApplicationBootstrap {
  private readonly baseUrl: string;
  private readonly assetsBaseUrl: string;
  private readonly logger = new Logger(PokeApiRepository.name);
  private readonly ALL_POKEMONS_CACHE_KEY = 'all_pokemons_list';

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly cacheService: ICacheService,
  ) {
    this.baseUrl = this.configService.get<string>('POKEAPI_BASE_URL') || 'https://pokeapi.co/api/v2/pokemon';
    this.assetsBaseUrl = this.configService.get<string>('POKEMON_3D_ASSETS_BASE_URL') || 'https://raw.githubusercontent.com/Pokemon-3D-api/assets/main/models/glb/regular';
  }

  async onApplicationBootstrap() {
    this.logger.log('Initializing Pokemon Cache (Warming up)...');
    await this.warmUpCache();
  }

  private async warmUpCache() {
    try {
      const { data } = await firstValueFrom(
        this.httpService.get<IPokemonList>(this.baseUrl, {
          params: { limit: 2000, offset: 0 },
        }),
      );
      await this.cacheService.set(this.ALL_POKEMONS_CACHE_KEY, data.results);
      this.logger.log(`Cache populated with ${data.results.length} pokemons.`);
    } catch (error) {
      this.logger.error('Failed to warm up pokemon cache', error);
    }
  }

  async findAll(limit: number, offset: number, search?: string): Promise<IPokemonList> {
    try {
      let allPokemons = await this.cacheService.get<IPokemon[]>(this.ALL_POKEMONS_CACHE_KEY);
      
      if (!allPokemons) {
        this.logger.warn('Cache empty during findAll, triggering emergency warm-up');
        await this.warmUpCache();
        allPokemons = await this.cacheService.get<IPokemon[]>(this.ALL_POKEMONS_CACHE_KEY) || [];
      }

      let filtered = allPokemons;
      if (search) {
        const query = search.toLowerCase();
        filtered = allPokemons.filter(p => p.name.toLowerCase().includes(query));
      }

      const paginated = filtered.slice(offset, offset + limit);

      return {
        count: filtered.length,
        next: (offset + limit) < filtered.length ? 'has_more' : null,
        previous: offset > 0 ? 'has_prev' : null,
        results: paginated
      };
    } catch (error) {
      const err = error as Error;
      this.logger.error(`Error in findAll: ${err.message}`);
      throw new InternalServerErrorException('Error retrieving pokemons');
    }
  }

  async findByName(name: string): Promise<IPokemonDetails> {
    const cacheKey = `pokemon_detail_${name.toLowerCase()}`;
    const cached = await this.cacheService.get<IPokemonDetails>(cacheKey);
    
    if (cached) return cached;

    try {
      const pokemonUrl = `${this.baseUrl}/${name.toLowerCase()}`;
      const speciesUrl = `${this.baseUrl}-species/${name.toLowerCase()}`;

      const [pokemonRes, speciesRes] = await Promise.all([
        firstValueFrom(this.httpService.get<any>(pokemonUrl)),
        firstValueFrom(this.httpService.get<any>(speciesUrl)).catch(() => ({ data: null }))
      ]);

      const data: IPokemonDetails = pokemonRes.data;
      
      if (data && data.id) {
        data.model3d = `${this.assetsBaseUrl}/${data.id}.glb`;
      }

      if (speciesRes.data) {
        data.flavor_texts = speciesRes.data.flavor_text_entries
          .filter((entry: any) => entry.language.name === 'en')
          .map((entry: any) => entry.flavor_text.replace(/\f/g, ' '));
        
        const genusEntry = speciesRes.data.genera.find((g: any) => g.language.name === 'en');
        data.genus = genusEntry ? genusEntry.genus : '';
      }
      
      // Cache details for 24 hours
      await this.cacheService.set(cacheKey, data, 86400000);

      return data;
    } catch (error) {
      const axiosError = error as AxiosError;
      if (axiosError.response?.status === 404) {
        throw new NotFoundException(`Pokemon ${name} not found`);
      }
      this.logger.error(`Error fetching pokemon ${name}: ${axiosError.message}`);
      throw new InternalServerErrorException(`Error fetching pokemon ${name}`);
    }
  }
}
