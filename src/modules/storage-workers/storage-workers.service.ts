import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { StorageWorkersRepository } from '../../database/repositories/storage-workers.repository';
import { StorageWorkerCreatedEvent } from '../../common/events/storage-worker-created.event';
import { storageWorkersCacheKey } from '../../common/cache/utils/storage-workers-cache-key';
import { STORAGE_WORKER_EVENTS } from '../../common/events/storage-worker-events.constants';
import { HasStorageWorkersResponse } from './types/has-storage-workers-response.type';
import { StorageWorkerResponse } from './types/storage-worker-response.type';
import type { CreateStorageWorkerDto } from './dto/create-storage-worker.dto';
import { CacheService } from '../../common/cache/cache.service';

@Injectable()
export class StorageWorkersService {
  private readonly logger = new Logger(StorageWorkersService.name);

  public constructor(
    private readonly storageWorkersRepository: StorageWorkersRepository,
    private readonly cacheService: CacheService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async create(createStorageWorkerDto: CreateStorageWorkerDto): Promise<StorageWorkerResponse> {
    const worker = await this.storageWorkersRepository.create({
      name: createStorageWorkerDto.name,
      token: createStorageWorkerDto.token,
      storageId: createStorageWorkerDto.storage_id ?? null,
    });

    await this.eventEmitter.emitAsync(STORAGE_WORKER_EVENTS.CREATED, new StorageWorkerCreatedEvent(worker.storageId));
    this.logger.log(`Created storage worker ${worker.id}`);

    return {
      id: worker.id,
      name: worker.name,
      token: worker.token,
      storage_id: worker.storageId,
    };
  }

  public async list(): Promise<StorageWorkerResponse[]> {
    const workers = await this.storageWorkersRepository.listAll();

    return workers.map((worker) => ({
      id: worker.id,
      name: worker.name,
      token: worker.token,
      storage_id: worker.storageId,
    }));
  }

  public async hasStorageWorkers(storageId: string): Promise<HasStorageWorkersResponse> {
    const has = await this.cacheService.remember<boolean>(
      storageWorkersCacheKey(storageId),
      () => this.storageWorkersRepository.storageHasAny(storageId),
      30_000,
    );

    return { has };
  }
}
