import type { TranslationCatalog } from '../catalogs/catalog.type';

declare module '@nestjs/i18n' {
  interface I18nTypes {
    translations: TranslationCatalog;
  }
}
