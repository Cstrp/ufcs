import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { Module } from '@nestjs/common';

import { AllExceptionsFilter, CachingModule, LoggingInterceptor } from './common';
import { ConfigModule } from './config';
import { DatabaseModule } from './database';
import { I18nModule } from './i18n';
import { FilesModule, HealthModule, StorageManagerModule, StorageWorkersModule, StoragesModule } from './modules';

@Module({
  imports: [
    ConfigModule,
    I18nModule,
    EventEmitterModule.forRoot({
      wildcard: false,
      delimiter: '.',
      maxListeners: 100,
      verboseMemoryLeak: true,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 120,
      },
    ]),
    CachingModule,
    DatabaseModule,
    StoragesModule,
    StorageWorkersModule,
    FilesModule,
    StorageManagerModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {}
