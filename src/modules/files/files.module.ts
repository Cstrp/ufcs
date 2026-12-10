import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-node';
import { LocalDisk, StorageModule } from '@nestjs/storage';

import { ConfigModule } from '../../config/config.module';
import { UPLOAD_DISK } from './files.constants';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';

@Module({
  imports: [
    StorageModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        default: UPLOAD_DISK,
        disks: {
          [UPLOAD_DISK]: new LocalDisk({
            root: configService.get<string>('storage.tempDir') ?? './.uploads',
          }),
        },
      }),
    }),
    MulterModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        limits: {
          fileSize: configService.getOrThrow<number>('upload.maxFileSizeBytes'),
        },
      }),
    }),
  ],
  controllers: [FilesController],
  providers: [FilesService],
})
export class FilesModule {}
