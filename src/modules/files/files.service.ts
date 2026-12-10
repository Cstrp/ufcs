import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { lookup } from 'mime-types';

import { filesSearchCacheKey } from '../../common/cache/utils/files-search-cache-key';
import { filesTreeCacheKey } from '../../common/cache/utils/files-tree-cache-key';
import { storageWorkersCacheKey } from '../../common/cache/utils/storage-workers-cache-key';
import { CacheService } from '../../common/cache/cache.service';
import { FileAlreadyExistsError } from '../../common/exceptions/errors/file-already-exists.error';
import { FileDownloadFailedError } from '../../common/exceptions/errors/file-download-failed.error';
import { StorageManagerUnavailableError } from '../../common/exceptions/errors/storage-manager-unavailable.error';
import { InvalidPathError } from '../../common/exceptions/errors/invalid-path.error';
import { StorageWithoutWorkersError } from '../../common/exceptions/errors/storage-without-workers.error';
import { FILE_EVENTS } from '../../common/events/file-events.constants';
import { FileDeletedRequestedEvent } from '../../common/events/file-deleted-requested.event';
import { FileDownloadRequestedEvent } from '../../common/events/file-download-requested.event';
import { FileUploadRequestedEvent } from '../../common/events/file-upload-requested.event';
import { FilesChangedEvent } from '../../common/events/files-changed.event';
import { assertValidFilePath } from '../../common/utils/assert-valid-file-path';
import { assertValidFolderName } from '../../common/utils/assert-valid-folder-name';
import { assertValidPath } from '../../common/utils/assert-valid-path';
import { buildFolderPath } from '../../common/utils/build-folder-path';
import { findAvailableFileName } from '../../common/utils/find-available-file-name';
import { getParentFolderPath } from '../../common/utils/get-parent-folder-path';
import { isPrismaErrorCode } from '../../common/utils/is-prisma-error-code';
import { normalizeDirectoryPrefix } from '../../common/utils/normalize-directory-prefix';
import { splitFileName } from '../../common/utils/split-file-name';
import { FilesRepository } from '../../database/repositories/files.repository';
import { StorageWorkersRepository } from '../../database/repositories/storage-workers.repository';
import { StoragesRepository } from '../../database/repositories/storages.repository';
import type { CreateFolderDto } from './dto/create-folder.dto';
import type { DownloadedFile } from './types/downloaded-file.type';
import type { FileSystemElement } from './types/file-system-element.type';
import type { SearchFileSystemElement } from './types/search-file-system-element.type';

interface UploadedFileRow {
  id: string;
  storageId: string;
  path: string;
}

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  public constructor(
    private readonly filesRepository: FilesRepository,
    private readonly storageWorkersRepository: StorageWorkersRepository,
    private readonly storagesRepository: StoragesRepository,
    private readonly cacheService: CacheService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async createFolder(storageId: string, createFolderDto: CreateFolderDto): Promise<void> {
    assertValidFilePath(createFolderDto.path);
    assertValidFolderName(createFolderDto.folder_name);

    const path = buildFolderPath(createFolderDto.path, createFolderDto.folder_name);

    try {
      await this.filesRepository.createFolder({
        path,
        size: 0n,
        storageId,
      });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new FileAlreadyExistsError();
      }

      throw error;
    }

    await this.eventEmitter.emitAsync(FILE_EVENTS.CHANGED, new FilesChangedEvent(storageId));
  }

  public async uploadTo(storageId: string, path: string, data: Buffer): Promise<void> {
    await this.ensureStorageWorkers(storageId);
    assertValidFilePath(path);

    let file: UploadedFileRow;

    try {
      file = await this.filesRepository.createFile({
        path,
        size: BigInt(data.length),
        storageId,
      });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new FileAlreadyExistsError();
      }

      throw error;
    }

    await this.processUpload(file, data);
  }

  public async uploadAnyway(storageId: string, path: string, data: Buffer): Promise<void> {
    await this.ensureStorageWorkers(storageId);
    assertValidFilePath(path);

    const file = await this.createFileWithAvailableName(storageId, path, BigInt(data.length));

    await this.processUpload(file, data);
  }

  public async listDirectory(storageId: string, path: string): Promise<FileSystemElement[]> {
    assertValidPath(path);

    const prefix = normalizeDirectoryPrefix(path);

    return this.cacheService.remember<FileSystemElement[]>(
      filesTreeCacheKey(storageId, prefix),
      () => this.filesRepository.listDirectory(storageId, prefix),
      30_000,
    );
  }

  public async search(storageId: string, path: string, searchPath: string): Promise<SearchFileSystemElement[]> {
    assertValidPath(path);

    const prefix = normalizeDirectoryPrefix(path);

    return this.cacheService.remember<SearchFileSystemElement[]>(
      filesSearchCacheKey(storageId, prefix, searchPath),
      () => this.filesRepository.search(storageId, prefix ? `${prefix}/` : '', searchPath),
      30_000,
    );
  }

  public async download(storageId: string, path: string): Promise<DownloadedFile> {
    assertValidFilePath(path);

    const file = await this.filesRepository.findExistingFile(storageId, path);
    const results = await this.eventEmitter.emitAsync(
      FILE_EVENTS.DOWNLOAD_REQUESTED,
      new FileDownloadRequestedEvent(file.id, storageId),
    );
    const data = results[0];

    if (!Buffer.isBuffer(data)) {
      throw new FileDownloadFailedError();
    }

    const fileName = path.split('/').pop() ?? 'unnamed.bin';

    return {
      data,
      fileName,
      contentType: lookup(fileName) || 'application/octet-stream',
    };
  }

  public async delete(storageId: string, path: string): Promise<void> {
    if (!path) {
      throw new InvalidPathError();
    }

    assertValidPath(path);

    const messageIds = await this.filesRepository.listChunkMessageIds(storageId, path);

    if (messageIds.length > 0) {
      const storage = await this.storagesRepository.getById(storageId);

      await this.eventEmitter.emitAsync(
        FILE_EVENTS.DELETE_REQUESTED,
        new FileDeletedRequestedEvent(storageId, BigInt(storage.chat_id), messageIds),
      );
    }

    await this.filesRepository.deleteByPath(storageId, path);
    await this.filesRepository.ensureFolder(storageId, getParentFolderPath(path));

    await this.eventEmitter.emitAsync(FILE_EVENTS.CHANGED, new FilesChangedEvent(storageId));
  }

  private async processUpload(file: UploadedFileRow, data: Buffer): Promise<void> {
    try {
      const results = await this.eventEmitter.emitAsync(
        FILE_EVENTS.UPLOAD_REQUESTED,
        new FileUploadRequestedEvent(file.id, data, file.path.split('/').pop() ?? 'file'),
      );

      if (results.length === 0) {
        throw new StorageManagerUnavailableError();
      }

      await this.eventEmitter.emitAsync(FILE_EVENTS.CHANGED, new FilesChangedEvent(file.storageId));
    } catch (error) {
      this.logger.error(`Upload of file ${file.id} failed: ${error instanceof Error ? error.message : String(error)}`);

      await this.filesRepository.deleteById(file.id);
      await this.eventEmitter.emitAsync(FILE_EVENTS.CHANGED, new FilesChangedEvent(file.storageId));

      throw error;
    }
  }

  private async createFileWithAvailableName(storageId: string, path: string, size: bigint): Promise<UploadedFileRow> {
    const { pathWithoutExtension, extension } = splitFileName(path);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidates = await this.filesRepository.findCandidatePaths(storageId, pathWithoutExtension);
      const availablePath = findAvailableFileName(
        pathWithoutExtension,
        extension,
        candidates.map((candidate) => candidate.path),
      );

      try {
        return await this.filesRepository.createFile({
          path: availablePath,
          size,
          storageId,
        });
      } catch (error) {
        if (isPrismaErrorCode(error, 'P2002')) {
          continue;
        }

        throw error;
      }
    }

    throw new FileAlreadyExistsError();
  }

  private async ensureStorageWorkers(storageId: string): Promise<void> {
    const hasWorkers = await this.cacheService.remember<boolean>(
      storageWorkersCacheKey(storageId),
      () => this.storageWorkersRepository.storageHasAny(storageId),
      30_000,
    );

    if (!hasWorkers) {
      throw new StorageWithoutWorkersError();
    }
  }
}
