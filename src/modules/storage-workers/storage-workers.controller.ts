import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Post, Query } from '@nestjs/common';

import { HasStorageWorkersResponse } from './types/has-storage-workers-response.type';
import { StorageWorkerResponse } from './types/storage-worker-response.type';
import { HasStorageWorkersQueryDto } from './dto/has-storage-workers-query.dto';
import { CreateStorageWorkerDto } from './dto/create-storage-worker.dto';
import { StorageWorkersService } from './storage-workers.service';

@ApiTags('storage-workers')
@Controller('storage_workers')
export class StorageWorkersController {
  public constructor(private readonly storageWorkersService: StorageWorkersService) {}

  @Post()
  @ApiOperation({ summary: 'Register a Telegram bot worker' })
  @ApiCreatedResponse({ type: StorageWorkerResponse, description: 'Worker registered' })
  public create(@Body() createStorageWorkerDto: CreateStorageWorkerDto): Promise<StorageWorkerResponse> {
    return this.storageWorkersService.create(createStorageWorkerDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all storage workers' })
  @ApiOkResponse({ type: StorageWorkerResponse, isArray: true, description: 'Registered workers' })
  public list(): Promise<StorageWorkerResponse[]> {
    return this.storageWorkersService.list();
  }

  @Get('has_workers')
  @ApiOperation({ summary: 'Whether a storage has at least one worker' })
  @ApiOkResponse({ type: HasStorageWorkersResponse, description: 'Worker availability' })
  public hasStorageWorkers(@Query() query: HasStorageWorkersQueryDto): Promise<HasStorageWorkersResponse> {
    return this.storageWorkersService.hasStorageWorkers(query.storage_id);
  }
}
