import { CACHE_PREFIX } from '../cache-prefixes';

export const filesSearchCacheKey = (storageId: string, prefix: string, searchPath: string): string => {
  return `${CACHE_PREFIX.FILES_SEARCH}:${storageId}:${prefix}:${searchPath.toLocaleLowerCase()}`;
};
