import { CACHE_PREFIX } from '../cache-prefixes';

export const filesTreeCacheKey = (storageId: string, prefix: string): string => {
  return `${CACHE_PREFIX.FILES_TREE}:${storageId}:${prefix}`;
};
