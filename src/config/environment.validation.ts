const NUMERIC_VARIABLES = [
  'PORT',
  'TELEGRAM_RATE_LIMIT',
  'TELEGRAM_CHUNK_SIZE_BYTES',
  'TELEGRAM_REQUEST_TIMEOUT_MS',
  'CACHE_TTL_MS',
  'CACHE_MAX_KEYS',
  'MAX_UPLOAD_SIZE_BYTES',
];

export const validateEnvironment = (config: Record<string, unknown>): Record<string, unknown> => {
  const rawDatabaseUrl = config.DATABASE_URL;
  const databaseUrl = typeof rawDatabaseUrl === 'string' ? rawDatabaseUrl : '';
  if (!databaseUrl.trim()) {
    throw new Error('Environment validation failed: DATABASE_URL is required');
  }

  for (const variable of NUMERIC_VARIABLES) {
    const rawValue = config[variable];
    if (rawValue === undefined || rawValue === '') {
      continue;
    }

    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      throw new Error(`Environment validation failed: ${variable} must be a positive number`);
    }
  }

  const rawDefaultLocale = config.DEFAULT_LOCALE;
  const rawSupportedLocales = config.SUPPORTED_LOCALES;
  if (typeof rawDefaultLocale === 'string' && rawDefaultLocale.trim() && typeof rawSupportedLocales === 'string') {
    const supportedLocales = rawSupportedLocales
      .split(',')
      .map((locale) => locale.trim())
      .filter(Boolean);

    if (supportedLocales.length > 0 && !supportedLocales.includes(rawDefaultLocale.trim())) {
      throw new Error('Environment validation failed: DEFAULT_LOCALE must be included in SUPPORTED_LOCALES');
    }
  }

  return config;
};
