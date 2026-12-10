import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { FILE_EVENTS } from '../events/file-events.constants';
import type { FilesChangedEvent } from '../events/files-changed.event';
import { STORAGE_EVENTS } from '../events/storage-events.constants';
import { STORAGE_WORKER_EVENTS } from '../events/storage-worker-events.constants';
import type { StorageChangedEvent } from '../events/storage-changed.event';
import type { StorageDeletedEvent } from '../events/storage-deleted.event';
import type { StorageWorkerCreatedEvent } from '../events/storage-worker-created.event';
import { CACHE_PREFIX } from './cache-prefixes';
import { CacheService } from './cache.service';

@Injectable()
export class CacheInvalidationListener {
  private readonly logger = new Logger(CacheInvalidationListener.name);

  public constructor(private readonly cacheService: CacheService) {}

  @OnEvent(FILE_EVENTS.CHANGED, { async: true })
  public async handleFilesChanged(event: FilesChangedEvent): Promise<void> {
    await Promise.all([
      this.cacheService.invalidatePrefix(`${CACHE_PREFIX.FILES_TREE}:${event.storageId}:`),
      this.cacheService.invalidatePrefix(`${CACHE_PREFIX.FILES_SEARCH}:${event.storageId}:`),
      this.cacheService.invalidatePrefix(CACHE_PREFIX.STORAGE_LIST),
      this.cacheService.invalidatePrefix(`${CACHE_PREFIX.STORAGE_ITEM}:${event.storageId}`),
    ]);

    this.logger.debug(`Invalidated file caches for storage ${event.storageId}`);
  }

  @OnEvent(STORAGE_EVENTS.CHANGED, { async: true })
  public async handleStorageChanged(event: StorageChangedEvent): Promise<void> {
    await Promise.all([
      this.cacheService.invalidatePrefix(CACHE_PREFIX.STORAGE_LIST),
      this.cacheService.invalidatePrefix(`${CACHE_PREFIX.STORAGE_ITEM}:${event.storageId}`),
    ]);
  }

  @OnEvent(STORAGE_EVENTS.DELETED, { async: true })
  public async handleStorageDeleted(event: StorageDeletedEvent): Promise<void> {
    await Promise.all([
      this.cacheService.invalidatePrefix(CACHE_PREFIX.STORAGE_LIST),
      this.cacheService.invalidatePrefix(`${CACHE_PREFIX.STORAGE_ITEM}:${event.storageId}`),
      this.cacheService.invalidatePrefix(`${CACHE_PREFIX.FILES_TREE}:${event.storageId}:`),
      this.cacheService.invalidatePrefix(`${CACHE_PREFIX.FILES_SEARCH}:${event.storageId}:`),
      this.cacheService.invalidatePrefix(`${CACHE_PREFIX.STORAGE_WORKERS}:${event.storageId}`),
    ]);
  }

  @OnEvent(STORAGE_WORKER_EVENTS.CREATED, { async: true })
  public async handleStorageWorkerCreated(event: StorageWorkerCreatedEvent): Promise<void> {
    if (!event.storageId) {
      return;
    }

    await this.cacheService.invalidatePrefix(`${CACHE_PREFIX.STORAGE_WORKERS}:${event.storageId}`);
  }
}
