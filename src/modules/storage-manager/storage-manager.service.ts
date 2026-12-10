import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';

import type { FileDeletedRequestedEvent } from '../../common/events/file-deleted-requested.event';
import type { FileDownloadRequestedEvent } from '../../common/events/file-download-requested.event';
import type { FileUploadRequestedEvent } from '../../common/events/file-upload-requested.event';
import { StoragesRepository } from '../../database/repositories/storages.repository';
import { FilesRepository } from '../../database/repositories/files.repository';
import { FILE_EVENTS } from '../../common/events/file-events.constants';
import { TelegramApiService } from './telegram/telegram-api.service';

@Injectable()
export class StorageManagerService {
  private readonly logger = new Logger(StorageManagerService.name);
  private readonly chunkSize: number;

  public constructor(
    private readonly storagesRepository: StoragesRepository,
    private readonly filesRepository: FilesRepository,
    private readonly telegramApiService: TelegramApiService,
    configService: ConfigService,
  ) {
    this.chunkSize = configService.get<number>('telegram.chunkSizeBytes') ?? 20 * 1024 * 1024;
  }

  @OnEvent(FILE_EVENTS.UPLOAD_REQUESTED, { suppressErrors: false })
  public async handleUploadRequested(event: FileUploadRequestedEvent): Promise<void> {
    const storage = await this.storagesRepository.getByFileId(event.fileId);
    const chunks = this.splitIntoChunks(event.data);
    const chatId = BigInt(storage.chat_id);

    this.logger.debug(`Uploading ${chunks.length} chunk(s) for file ${event.fileId}`);

    const settled = await Promise.allSettled(
      chunks.map(async (chunk, position) => ({
        position,
        uploaded: await this.telegramApiService.uploadChunk(chunk, chatId, storage.id, event.fileName, position),
      })),
    );

    type ChunkUpload = Awaited<ReturnType<typeof this.telegramApiService.uploadChunk>>;
    const uploadedChunks = settled
      .filter(
        (result): result is PromiseFulfilledResult<{ position: number; uploaded: ChunkUpload }> =>
          result.status === 'fulfilled',
      )
      .map((result) => result.value);
    const failed = settled.filter((result) => result.status === 'rejected');

    if (failed.length > 0) {
      // Best effort: messages that did reach Telegram are removed again.
      await Promise.all(
        uploadedChunks
          .filter((chunk) => chunk.uploaded.telegramMessageId !== null)
          .map((chunk) =>
            this.telegramApiService.deleteMessage(chatId, chunk.uploaded.telegramMessageId as number, storage.id),
          ),
      );

      throw failed[0].reason;
    }

    await this.filesRepository.createChunks(
      event.fileId,
      uploadedChunks.map((chunk) => ({
        telegramFileId: chunk.uploaded.telegramFileId,
        telegramMessageId: chunk.uploaded.telegramMessageId,
        position: chunk.position,
      })),
    );
    await this.filesRepository.markAsUploaded(event.fileId);

    this.logger.debug(`Uploaded file ${event.fileId}`);
  }

  @OnEvent(FILE_EVENTS.DOWNLOAD_REQUESTED, { suppressErrors: false })
  public async handleDownloadRequested(event: FileDownloadRequestedEvent): Promise<Buffer> {
    const chunks = await this.filesRepository.listChunks(event.fileId);

    this.logger.debug(`Downloading ${chunks.length} chunk(s) for file ${event.fileId}`);

    const downloadedChunks = await Promise.all(
      chunks.map(async (chunk) => ({
        position: chunk.position,
        data: await this.telegramApiService.downloadChunk(chunk.telegramFileId, event.storageId),
      })),
    );

    downloadedChunks.sort((left, right) => left.position - right.position);

    return Buffer.concat(downloadedChunks.map((chunk) => chunk.data));
  }

  @OnEvent(FILE_EVENTS.DELETE_REQUESTED, { suppressErrors: false })
  public async handleDeleteRequested(event: FileDeletedRequestedEvent): Promise<void> {
    if (event.messageIds.length === 0) {
      return;
    }

    this.logger.debug(`Deleting ${event.messageIds.length} Telegram message(s) for storage ${event.storageId}`);

    await Promise.all(
      event.messageIds.map((messageId) =>
        this.telegramApiService.deleteMessage(event.chatId, messageId, event.storageId),
      ),
    );
  }

  private splitIntoChunks(data: Buffer): Buffer[] {
    if (data.length === 0) {
      return [];
    }

    const chunks: Buffer[] = [];
    for (let offset = 0; offset < data.length; offset += this.chunkSize) {
      chunks.push(data.subarray(offset, offset + this.chunkSize));
    }

    return chunks;
  }
}
