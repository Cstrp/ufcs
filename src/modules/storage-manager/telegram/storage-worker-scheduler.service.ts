import { setTimeout as sleep } from 'node:timers/promises';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { StorageWorkersRepository } from '../../../database/repositories/storage-workers.repository';

@Injectable()
export class StorageWorkerSchedulerService {
  private readonly logger = new Logger(StorageWorkerSchedulerService.name);
  private readonly rateLimit: number;

  public constructor(
    private readonly storageWorkersRepository: StorageWorkersRepository,
    configService: ConfigService,
  ) {
    this.rateLimit = configService.get<number>('telegram.rateLimit') ?? 18;
  }

  public async getToken(storageId: string): Promise<string> {
    let attempt = 0;

    while (true) {
      const token = await this.storageWorkersRepository.acquireToken(storageId, this.rateLimit);

      if (token) {
        return token;
      }

      attempt += 1;
      if (attempt === 1 || attempt % 10 === 0) {
        this.logger.debug(`Waiting for a free storage worker for storage ${storageId}`);
      }

      await sleep(1_000);
    }
  }
}
