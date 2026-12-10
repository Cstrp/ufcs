import { CACHE_PREFIX } from '../cache-prefixes';

export const storageWorkersCacheKey = (storageId: string): string => {
  return `${CACHE_PREFIX.STORAGE_WORKERS}:${storageId}`;
};
