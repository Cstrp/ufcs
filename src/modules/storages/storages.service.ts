import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { storageListCacheKey } from '../../common/cache/utils/storage-list-cache-key';
import { storageItemCacheKey } from '../../common/cache/utils/storage-item-cache-key';
import { StoragesRepository } from '../../database/repositories/storages.repository';
import type { StorageWithInfoResponse } from './types/storage-with-info-response.type';
import { StorageChangedEvent } from '../../common/events/storage-changed.event';
import type { StoragesListResponse } from './types/storages-list-response.type';
import { StorageDeletedEvent } from '../../common/events/storage-deleted.event';
import { STORAGE_EVENTS } from '../../common/events/storage-events.constants';
import type { StorageResponse } from './types/storage-response.type';
import type { CreateStorageDto } from './dto/create-storage.dto';
import { CacheService } from '../../common/cache/cache.service';

@Injectable()
export class StoragesService {
  private readonly logger = new Logger(StoragesService.name);

  public constructor(
    private readonly storagesRepository: StoragesRepository,
    private readonly cacheService: CacheService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async create(createStorageDto: CreateStorageDto): Promise<StorageResponse> {
    const storage = await this.storagesRepository.create(createStorageDto.name, BigInt(createStorageDto.chat_id));

    await this.eventEmitter.emitAsync(STORAGE_EVENTS.CHANGED, new StorageChangedEvent(storage.id));
    this.logger.log(`Created storage ${storage.id}`);

    return storage;
  }

  public async list(): Promise<StoragesListResponse> {
    const storages = await this.cacheService.remember<StorageWithInfoResponse[]>(
      storageListCacheKey(),
      () => this.storagesRepository.list(),
      30_000,
    );

    return { storages };
  }

  public async get(storageId: string): Promise<StorageResponse> {
    return this.cacheService.remember<StorageResponse>(
      storageItemCacheKey(storageId),
      () => this.storagesRepository.getById(storageId),
      30_000,
    );
  }

  public async delete(storageId: string): Promise<void> {
    await this.storagesRepository.delete(storageId);
    await this.eventEmitter.emitAsync(STORAGE_EVENTS.DELETED, new StorageDeletedEvent(storageId));
    this.logger.log(`Deleted storage ${storageId}`);
  }
}
