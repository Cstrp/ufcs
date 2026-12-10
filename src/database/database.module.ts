import { Global, Module } from '@nestjs/common';

import { PrismaService } from './prisma.service';
import { FilesRepository } from './repositories/files.repository';
import { StorageWorkersRepository } from './repositories/storage-workers.repository';
import { StoragesRepository } from './repositories/storages.repository';

const REPOSITORIES = [FilesRepository, StoragesRepository, StorageWorkersRepository];

@Global()
@Module({
  providers: [PrismaService, ...REPOSITORIES],
  exports: [PrismaService, ...REPOSITORIES],
})
export class DatabaseModule {}
