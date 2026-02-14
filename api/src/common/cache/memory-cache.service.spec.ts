import { Test, TestingModule } from '@nestjs/testing';
import { MemoryCacheService } from './memory-cache.service';

describe('MemoryCacheService', () => {
  let service: MemoryCacheService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MemoryCacheService],
    }).compile();

    service = module.get<MemoryCacheService>(MemoryCacheService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should set and get a value', async () => {
    await service.set('key', 'value');
    expect(await service.get('key')).toBe('value');
  });

  it('should return null for non-existent key', async () => {
    expect(await service.get('non-existent')).toBeNull();
  });

  it('should expire values', async () => {
    jest.useFakeTimers();
    await service.set('key', 'value', 100);
    
    expect(await service.get('key')).toBe('value');
    
    jest.advanceTimersByTime(150);
    expect(await service.get('key')).toBeNull();
    
    jest.useRealTimers();
  });

  it('should delete values', async () => {
    await service.set('key', 'value');
    await service.delete('key');
    expect(await service.get('key')).toBeNull();
  });

  it('should clear all values', async () => {
    await service.set('key1', 'value1');
    await service.set('key2', 'value2');
    await service.clear();
    expect(await service.get('key1')).toBeNull();
    expect(await service.get('key2')).toBeNull();
  });
});
