import { enCatalog, ruCatalog } from '../i18n';
import type { TranslationCatalog } from '../i18n/catalogs/catalog.type';

export type Locale = 'en' | 'ru';

const CATALOGS: Record<Locale, TranslationCatalog> = { en: enCatalog, ru: ruCatalog };

export const catalogText = (locale: Locale, key: string, args: Record<string, string> = {}): string => {
  const [group, ...path] = key.split('.');
  let value: unknown = (CATALOGS[locale] as unknown as Record<string, unknown>)[group];

  for (const part of path) {
    value = (value as Record<string, unknown> | undefined)?.[part];
  }

  let text = typeof value === 'string' ? value : key;

  for (const [name, replacement] of Object.entries(args)) {
    text = text.replaceAll(`{${name}}`, replacement);
  }

  return text;
};
