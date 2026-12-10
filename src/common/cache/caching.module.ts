import { CacheModule } from '@nestjs/cache-manager';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { CacheInvalidationListener } from './cache-invalidation.listener';
import { ConfigModule } from '../../config/config.module';
import { CacheService } from './cache.service';

@Global()
@Module({
  imports: [
    CacheModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        ttl: configService.get<number>('cache.ttlMs') ?? 60_000,
        namespace: 'ufcs',
      }),
    }),
  ],
  providers: [CacheService, CacheInvalidationListener],
  exports: [CacheService],
})
export class CachingModule {}
