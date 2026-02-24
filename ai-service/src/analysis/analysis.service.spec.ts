import { Test, TestingModule } from '@nestjs/testing';
import { AnalysisService } from './analysis.service';
import { GROQ_PROVIDER_TOKEN, GEMINI_PROVIDER_TOKEN } from '../common/constants/analysis.constants';
import { IPokemonAnalysisRequest } from '@shared';

describe('AnalysisService', () => {
  let service: AnalysisService;

  beforeEach(async () => {
    const mockProvider = {
      stream: jest.fn().mockResolvedValue({
          [Symbol.asyncIterator]: async function* () {
              yield 'Scientific description of a Pokemon.';
          }
      }),
      generateAudioStream: jest.fn().mockResolvedValue(undefined)
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalysisService,
        {
          provide: GROQ_PROVIDER_TOKEN,
          useValue: mockProvider,
        },
        {
          provide: GEMINI_PROVIDER_TOKEN,
          useValue: mockProvider,
        },
        {
          provide: 'OPENAI_PROVIDER_TOKEN',
          useValue: mockProvider,
        },
        {
          provide: 'ELEVEN_LABS_PROVIDER_TOKEN',
          useValue: mockProvider,
        }
      ],
    }).compile();

    service = module.get<AnalysisService>(AnalysisService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should call groqProvider.stream when responseMode is text', async () => {
    const data: IPokemonAnalysisRequest = {
      pokemonName: 'Pikachu',
      stats: [{ name: 'hp', value: 35 }],
      types: ['electric'],
      descriptions: ['Mouse Pokemon'],
      responseMode: 'text'
    };

    const result = await service.generatePokedexEntry(data);
    let text = '';
    for await (const chunk of result as any) {
        text += chunk;
    }

    expect(text).toEqual('Scientific description of a Pokemon.');
  });
});
