import { Global, Module } from '@nestjs/common';
import { ICacheService } from './cache.service.interface';
import { MemoryCacheService } from './memory-cache.service';

@Global()
@Module({
  providers: [
    {
      provide: ICacheService,
      useClass: MemoryCacheService,
    },
  ],
  exports: [ICacheService],
})
export class CacheModule {}
