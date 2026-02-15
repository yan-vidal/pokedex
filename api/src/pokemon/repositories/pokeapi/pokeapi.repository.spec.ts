import { Test, TestingModule } from '@nestjs/testing';
import { PokeApiRepository } from './pokeapi.repository';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { ICacheService } from '../../../common/cache/cache.service.interface';
import { of, throwError } from 'rxjs';
import {  NotFoundException } from '@nestjs/common';
import { AxiosResponse, InternalAxiosRequestConfig } from 'axios';

describe('PokeApiRepository', () => {
  let repository: PokeApiRepository;
  let httpService: jest.Mocked<HttpService>;
  let cacheService: jest.Mocked<ICacheService>;

  const mockAxiosResponse = <T>(data: T): AxiosResponse<T> => ({
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: {} as InternalAxiosRequestConfig,
  });

  beforeEach(async () => {
    const mockHttpService = {
      get: jest.fn(),
    };
    const mockConfigService = {
      get: jest.fn().mockImplementation((key: string) => {
        if (key === 'POKEAPI_BASE_URL') return 'https://pokeapi.co/api/v2/pokemon';
        return null;
      }),
    };
    const mockCacheService = {
      get: jest.fn(),
      set: jest.fn(),
      delete: jest.fn(),
      clear: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PokeApiRepository,
        { provide: HttpService, useValue: mockHttpService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: ICacheService, useValue: mockCacheService },
      ],
    }).compile();

    repository = module.get<PokeApiRepository>(PokeApiRepository);
    httpService = module.get(HttpService);
    cacheService = module.get(ICacheService) as jest.Mocked<ICacheService>;
  });

  describe('findAll', () => {
    const mockPokemonList = [
      { name: 'bulbasaur', url: 'url1' },
      { name: 'ivysaur', url: 'url2' },
      { name: 'venusaur', url: 'url3' },
    ];

    it('should return paginated pokemons from cache', async () => {
      cacheService.get.mockResolvedValue(mockPokemonList);

      const result = await repository.findAll(2, 0);

      expect(result.results).toHaveLength(2);
      expect(result.results[0].name).toBe('bulbasaur');
      expect(result.count).toBe(3);
      expect(result.next).toBe('has_more');
    });

    it('should filter pokemons by search term', async () => {
      cacheService.get.mockResolvedValue(mockPokemonList);

      const result = await repository.findAll(10, 0, 'vys');

      expect(result.results).toHaveLength(1);
      expect(result.results[0].name).toBe('ivysaur');
      expect(result.count).toBe(1);
    });

    it('should trigger warm-up if cache is empty', async () => {
      cacheService.get.mockResolvedValueOnce(null).mockResolvedValueOnce(mockPokemonList);
      httpService.get.mockReturnValue(of(mockAxiosResponse({ results: mockPokemonList })));

      await repository.findAll(10, 0);

      expect(httpService.get).toHaveBeenCalled();
      expect(cacheService.set).toHaveBeenCalledWith('all_pokemons_list', mockPokemonList);
    });
  });

  describe('findByName', () => {
    it('should return cached details if available', async () => {
      const cachedData = { id: 1, name: 'bulbasaur' };
      cacheService.get.mockResolvedValue(cachedData);

      const result = await repository.findByName('bulbasaur');

      expect(result).toEqual(cachedData);
      expect(httpService.get).not.toHaveBeenCalled();
    });

    it('should fetch from API and cache if not in cache', async () => {
      cacheService.get.mockResolvedValue(null);
      const apiData = { id: 1, name: 'bulbasaur' };
      httpService.get.mockReturnValue(of(mockAxiosResponse(apiData)));

      const result = await repository.findByName('bulbasaur');

      expect(result.name).toBe('bulbasaur');
      expect(cacheService.set).toHaveBeenCalledWith(
        'pokemon_detail_bulbasaur',
        expect.any(Object),
        3600000
      );
    });

    it('should throw NotFoundException on 404', async () => {
      cacheService.get.mockResolvedValue(null);
      httpService.get.mockReturnValue(throwError(() => ({
        response: { status: 404 }
      })));

      await expect(repository.findByName('unknown')).rejects.toThrow(NotFoundException);
    });
  });
});
