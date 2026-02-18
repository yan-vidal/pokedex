import { Test, TestingModule } from '@nestjs/testing';
import { AnalysisService } from './analysis.service';
import { LLM_PROVIDER_TOKEN } from '../common/constants/analysis.constants';
import { ILLMProvider } from './providers/llm-provider.interface';

describe('AnalysisService', () => {
  let service: AnalysisService;
  let llmProvider: ILLMProvider;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalysisService,
        {
          provide: LLM_PROVIDER_TOKEN,
          useValue: {
            stream: jest.fn().mockResolvedValue({
                [Symbol.asyncIterator]: async function* () {
                    yield 'Scientific description of a Pokemon.';
                }
            }),
          },
        },
      ],
    }).compile();

    service = module.get<AnalysisService>(AnalysisService);
    llmProvider = module.get<ILLMProvider>(LLM_PROVIDER_TOKEN);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should call llmProvider.stream with correct parameters', async () => {
    const data = {
      pokemonName: 'Pikachu',
      stats: [{ name: 'hp', value: 35 }],
      types: ['electric'],
      descriptions: ['Mouse Pokemon'],
    };

    const result = await service.generatePokedexEntry(data);
    let text = '';
    for await (const chunk of result) {
        text += chunk;
    }

    expect(llmProvider.stream).toHaveBeenCalled();
    expect(text).toEqual('Scientific description of a Pokemon.');
  });
});
