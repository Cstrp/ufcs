import { Module } from '@nestjs/common';

import { StorageManagerService } from './storage-manager.service';
import { StorageWorkerSchedulerService } from './telegram/storage-worker-scheduler.service';
import { TelegramApiService } from './telegram/telegram-api.service';

@Module({
  providers: [StorageManagerService, StorageWorkerSchedulerService, TelegramApiService],
})
export class StorageManagerModule {}
