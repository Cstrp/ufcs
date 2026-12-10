import { Module } from '@nestjs/common';

import { StorageWorkersController } from './storage-workers.controller';
import { StorageWorkersService } from './storage-workers.service';

@Module({
  controllers: [StorageWorkersController],
  providers: [StorageWorkersService],
  exports: [StorageWorkersService],
})
export class StorageWorkersModule {}
