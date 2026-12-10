import { CACHE_PREFIX } from '../cache-prefixes';

export const storageItemCacheKey = (storageId: string): string => {
  return `${CACHE_PREFIX.STORAGE_ITEM}:${storageId}`;
};
