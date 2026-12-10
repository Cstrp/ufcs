export interface Configuration {
  nodeEnv: string;
  port: number;
  database: {
    url: string;
  };
  telegram: {
    apiBaseUrl: string;
    rateLimit: number;
    chunkSizeBytes: number;
    requestTimeoutMs: number;
  };
  cache: {
    ttlMs: number;
    maxKeys: number;
  };
  corsOrigins: string[];
  upload: {
    maxFileSizeBytes: number;
  };
  storage: {
    tempDir: string;
  };
  i18n: {
    defaultLocale: string;
    supportedLocales: string[];
  };
}
