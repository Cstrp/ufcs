import type { Configuration } from './types/configuration.type';

const asNumber = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : fallback;
};

const asList = (value: string | undefined, fallback = '*'): string[] =>
  (value ?? fallback)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

export default (): Configuration => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: asNumber(process.env.PORT, 3000),
  database: {
    url: process.env.DATABASE_URL ?? 'file:./dev.db',
  },
  telegram: {
    apiBaseUrl: process.env.TELEGRAM_API_BASE_URL ?? 'https://api.telegram.org',
    rateLimit: asNumber(process.env.TELEGRAM_RATE_LIMIT, 18),
    chunkSizeBytes: asNumber(process.env.TELEGRAM_CHUNK_SIZE_BYTES, 20 * 1024 * 1024),
    requestTimeoutMs: asNumber(process.env.TELEGRAM_REQUEST_TIMEOUT_MS, 60_000),
  },
  cache: {
    ttlMs: asNumber(process.env.CACHE_TTL_MS, 60_000),
    maxKeys: asNumber(process.env.CACHE_MAX_KEYS, 5_000),
  },
  corsOrigins: asList(process.env.CORS_ORIGINS),
  upload: {
    maxFileSizeBytes: asNumber(process.env.MAX_UPLOAD_SIZE_BYTES, 2 * 1024 * 1024 * 1024),
  },
  storage: {
    tempDir: process.env.UPLOAD_TEMP_DIR ?? './.uploads',
  },
  i18n: {
    defaultLocale: process.env.DEFAULT_LOCALE ?? 'en',
    supportedLocales: asList(process.env.SUPPORTED_LOCALES, 'en,ru'),
  },
});
