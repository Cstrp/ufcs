import {
  AcceptLanguageLocaleResolver,
  I18nModule as NestI18nModule,
  InMemoryI18nLoader,
  QueryLocaleResolver,
} from '@nestjs/i18n';
import type { I18nCatalog, I18nCatalogs } from '@nestjs/i18n';
import { ConfigService } from '@nestjs/config';
import { Module } from '@nestjs/common';

import { ConfigModule } from '../config';
import { enCatalog, ruCatalog } from './catalogs';
import type { TranslationCatalog } from './catalogs/catalog.type';

const toCatalogs = (catalogs: Record<string, TranslationCatalog>): I18nCatalogs =>
  Object.fromEntries(Object.entries(catalogs).map(([locale, catalog]) => [locale, catalog as unknown as I18nCatalog]));

@Module({
  imports: [
    NestI18nModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        loader: new InMemoryI18nLoader(toCatalogs({ en: enCatalog, ru: ruCatalog })),
        defaultLocale: configService.get<string>('i18n.defaultLocale') ?? 'en',
        supportedLocales: configService.get<string[]>('i18n.supportedLocales') ?? ['en', 'ru'],
        resolvers: [new QueryLocaleResolver('lang'), new AcceptLanguageLocaleResolver()],
        responseHeaders: true,
      }),
    }),
  ],
  exports: [NestI18nModule],
})
export class I18nModule {}
