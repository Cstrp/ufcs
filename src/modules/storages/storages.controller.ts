import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post } from '@nestjs/common';

import { StoragesListResponse } from './types/storages-list-response.type';
import { StorageResponse } from './types/storage-response.type';
import { CreateStorageDto } from './dto/create-storage.dto';
import { StoragesService } from './storages.service';

@ApiTags('storages')
@Controller('storages')
export class StoragesController {
  public constructor(private readonly storagesService: StoragesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a storage' })
  @ApiCreatedResponse({ type: StorageResponse, description: 'Storage created' })
  public create(@Body() createStorageDto: CreateStorageDto): Promise<StorageResponse> {
    return this.storagesService.create(createStorageDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all storages' })
  @ApiOkResponse({ type: StoragesListResponse, description: 'Storages with usage statistics' })
  public list(): Promise<StoragesListResponse> {
    return this.storagesService.list();
  }

  @Get(':storageId')
  @ApiOperation({ summary: 'Get one storage' })
  @ApiOkResponse({ type: StorageResponse, description: 'Storage details' })
  public get(@Param('storageId', ParseUUIDPipe) storageId: string): Promise<StorageResponse> {
    return this.storagesService.get(storageId);
  }

  @Delete(':storageId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a storage together with its files, chunks and workers assignments' })
  @ApiNoContentResponse({ description: 'Storage deleted; the response body is empty' })
  public delete(@Param('storageId', ParseUUIDPipe) storageId: string): Promise<void> {
    return this.storagesService.delete(storageId);
  }
}
