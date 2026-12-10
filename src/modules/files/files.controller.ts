import { FileInterceptor } from '@nestjs/platform-node';
import type { NodeResponse } from '@nestjs/platform-node';
import { Storage, StoredUpload, uploadToDisk } from '@nestjs/storage';
import { ApiBody, ApiConsumes, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';

import { FileRequiredError } from '../../common/exceptions/errors/file-required.error';
import { SearchPathRequiredError } from '../../common/exceptions/errors/search-path-required.error';
import { ParseUuidPipe } from '../../common/pipes/parse-uuid.pipe';
import { assertValidFilePath } from '../../common/utils/assert-valid-file-path';
import { buildFilePath } from '../../common/utils/build-file-path';
import { sanitizeDownloadFileName } from '../../common/utils/sanitize-download-file-name';
import { sanitizeFileName } from '../../common/utils/sanitize-file-name';
import { CreateFolderDto } from './dto/create-folder.dto';
import { SearchFilesQueryDto } from './dto/search-files-query.dto';
import { UploadFileDto } from './dto/upload-file.dto';
import { UPLOAD_DISK } from './files.constants';
import { FilesService } from './files.service';
import { FileSystemElement } from './types/file-system-element.type';
import { SearchFileSystemElement } from './types/search-file-system-element.type';

const UPLOAD_STORAGE = uploadToDisk({ disk: UPLOAD_DISK });

const UPLOAD_BODY = ApiBody({
  required: true,
  schema: {
    type: 'object',
    properties: {
      file: { type: 'string', format: 'binary', description: 'File to upload' },
      path: {
        type: 'string',
        example: 'docs',
        description: 'Target folder path, or an empty string for the storage root',
      },
    },
    required: ['file', 'path'],
  },
});

@ApiTags('files')
@Controller('storages/:storageId/files')
export class FilesController {
  public constructor(
    private readonly filesService: FilesService,
    private readonly storage: Storage,
  ) {}

  @Post('create_folder')
  @ApiOperation({ summary: 'Create a folder inside a storage' })
  @ApiCreatedResponse({ description: 'Folder created; the response body is empty' })
  public createFolder(
    @Param('storageId', ParseUuidPipe) storageId: string,
    @Body() createFolderDto: CreateFolderDto,
  ): Promise<void> {
    return this.filesService.createFolder(storageId, createFolderDto);
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { storage: UPLOAD_STORAGE }))
  @ApiOperation({
    summary: 'Upload a file, renaming it if the name is taken',
    description:
      'The file is stored under `path/<original name>`; when that path already exists, a numbered name is picked, e.g. `report (1).txt`.',
  })
  @ApiConsumes('multipart/form-data')
  @UPLOAD_BODY
  @ApiCreatedResponse({ description: 'File uploaded; the response body is empty' })
  public async upload(
    @Param('storageId', ParseUuidPipe) storageId: string,
    @UploadedFile() file: StoredUpload | undefined,
    @Body() uploadFileDto: UploadFileDto,
  ): Promise<void> {
    if (!file) {
      throw new FileRequiredError();
    }

    assertValidFilePath(uploadFileDto.path);
    const path = buildFilePath(uploadFileDto.path, sanitizeFileName(file.originalname || 'unnamed'));
    const data = await this.readStoredUpload(file);

    return this.filesService.uploadAnyway(storageId, path, data);
  }

  @Post('upload_to')
  @UseInterceptors(FileInterceptor('file', { storage: UPLOAD_STORAGE }))
  @ApiOperation({
    summary: 'Upload a file to an exact path',
    description: 'Fails with `409` when a file already exists at `path`.',
  })
  @ApiConsumes('multipart/form-data')
  @UPLOAD_BODY
  @ApiCreatedResponse({ description: 'File uploaded; the response body is empty' })
  public async uploadTo(
    @Param('storageId', ParseUuidPipe) storageId: string,
    @UploadedFile() file: StoredUpload | undefined,
    @Body() uploadFileDto: UploadFileDto,
  ): Promise<void> {
    if (!file) {
      throw new FileRequiredError();
    }

    const data = await this.readStoredUpload(file);

    return this.filesService.uploadTo(storageId, uploadFileDto.path, data);
  }

  @Get(['tree', 'tree/*path'])
  @ApiOperation({ summary: 'List the elements of a folder' })
  @ApiOkResponse({ type: FileSystemElement, isArray: true, description: 'Folder contents' })
  public listDirectory(
    @Param('storageId', ParseUuidPipe) storageId: string,
    @Param('path') path: string | string[] | undefined,
  ): Promise<FileSystemElement[]> {
    return this.filesService.listDirectory(storageId, this.joinPathParam(path));
  }

  @Get('download/*path')
  @ApiOperation({ summary: 'Download a file' })
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' }, description: 'File content' })
  public async download(
    @Param('storageId', ParseUuidPipe) storageId: string,
    @Param('path') path: string | string[],
    @Res({ passthrough: true }) response: NodeResponse,
  ): Promise<StreamableFile> {
    const downloadedFile = await this.filesService.download(storageId, this.joinPathParam(path));

    response.setHeader('Content-Type', downloadedFile.contentType);
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${sanitizeDownloadFileName(downloadedFile.fileName)}"`,
    );

    return new StreamableFile(downloadedFile.data);
  }

  @Get(['search', 'search/*path'])
  @ApiOperation({ summary: 'Search files by path fragment' })
  @ApiOkResponse({ type: SearchFileSystemElement, isArray: true, description: 'Matching paths' })
  public search(
    @Param('storageId', ParseUuidPipe) storageId: string,
    @Param('path') path: string | string[] | undefined,
    @Query() query: SearchFilesQueryDto,
  ): Promise<SearchFileSystemElement[]> {
    if (query.search_path === undefined) {
      throw new SearchPathRequiredError();
    }

    return this.filesService.search(storageId, this.joinPathParam(path), query.search_path);
  }

  @Delete('*path')
  @ApiOperation({ summary: 'Delete a file, or a folder and its contents' })
  @ApiOkResponse({ description: 'Deleted; the response body is empty' })
  public delete(
    @Param('storageId', ParseUuidPipe) storageId: string,
    @Param('path') path: string | string[],
  ): Promise<void> {
    return this.filesService.delete(storageId, this.joinPathParam(path));
  }

  private joinPathParam(path: string | string[] | undefined): string {
    return Array.isArray(path) ? path.join('/') : (path ?? '');
  }

  private async readStoredUpload(file: StoredUpload): Promise<Buffer> {
    const disk = this.storage.disk(UPLOAD_DISK);
    const data = await disk.getBuffer(file.key);
    await disk.delete(file.key);

    return data;
  }
}
