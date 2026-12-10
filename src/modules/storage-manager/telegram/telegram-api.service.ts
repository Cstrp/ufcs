import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { TelegramApiError } from '../../../common/exceptions/errors/telegram-api.error';
import { StorageWorkerSchedulerService } from './storage-worker-scheduler.service';

interface TelegramUploadResponse {
  ok: boolean;
  result: {
    message_id: number;
    document: {
      file_id: string;
    };
  };
}

interface TelegramGetFileResponse {
  ok: boolean;
  result: {
    file_path: string;
  };
}

interface TelegramOperation {
  key: string;
  label: string;
}

export interface UploadedChunk {
  telegramFileId: string;
  telegramMessageId: number | null;
}

const OPERATIONS = {
  uploadChunk: { key: 'operations.uploadChunk', label: 'upload chunk' },
  getFileMetadata: { key: 'operations.getFileMetadata', label: 'get file metadata' },
  downloadChunk: { key: 'operations.downloadChunk', label: 'download chunk' },
  deleteMessage: { key: 'operations.deleteMessage', label: 'delete message' },
} as const satisfies Record<string, TelegramOperation>;

@Injectable()
export class TelegramApiService {
  private readonly logger = new Logger(TelegramApiService.name);
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  public constructor(
    private readonly scheduler: StorageWorkerSchedulerService,
    configService: ConfigService,
  ) {
    this.baseUrl = configService.get<string>('telegram.apiBaseUrl')?.replace(/\/+$/, '') ?? 'https://api.telegram.org';
    this.timeoutMs = configService.get<number>('telegram.requestTimeoutMs') ?? 60_000;
  }

  public async uploadChunk(
    data: Buffer,
    chatId: bigint,
    storageId: string,
    fileName: string,
    position: number,
  ): Promise<UploadedChunk> {
    const token = await this.scheduler.getToken(storageId);
    const formData = new FormData();
    formData.append('chat_id', chatId.toString());
    formData.append(
      'document',
      new Blob([new Uint8Array(data)], { type: 'application/octet-stream' }),
      `${fileName}.part${position + 1}`,
    );

    const response = await this.request(
      `${this.baseUrl}/bot${token}/sendDocument`,
      {
        method: 'POST',
        body: formData,
      },
      OPERATIONS.uploadChunk,
    );
    const body = (await response.json()) as TelegramUploadResponse;

    if (!body.ok || !body.result?.document?.file_id) {
      throw new TelegramApiError('errors.telegramUploadResponseMissingDocument');
    }

    return {
      telegramFileId: body.result.document.file_id,
      telegramMessageId: body.result.message_id ?? null,
    };
  }

  public async downloadChunk(telegramFileId: string, storageId: string): Promise<Buffer> {
    const fileMetadataToken = await this.scheduler.getToken(storageId);
    const metadataUrl = new URL(`${this.baseUrl}/bot${fileMetadataToken}/getFile`);
    metadataUrl.searchParams.set('file_id', telegramFileId);

    const metadataResponse = await this.request(metadataUrl.toString(), undefined, OPERATIONS.getFileMetadata);
    const metadata = (await metadataResponse.json()) as TelegramGetFileResponse;

    if (!metadata.ok || !metadata.result?.file_path) {
      throw new TelegramApiError('errors.telegramMetadataMissing');
    }

    const downloadToken = await this.scheduler.getToken(storageId);
    const downloadUrl = `${this.baseUrl}/file/bot${downloadToken}/${metadata.result.file_path}`;
    const downloadResponse = await this.request(downloadUrl, undefined, OPERATIONS.downloadChunk);

    return Buffer.from(await downloadResponse.arrayBuffer());
  }

  /**
   * Removes a chunk message from the chat. Best effort: a message that is too
   * old (over 48 hours) or a chat where the bot lost message-deletion rights
   * is left in place, and the API delete still succeeds.
   */
  public async deleteMessage(chatId: bigint, messageId: number, storageId: string): Promise<boolean> {
    const token = await this.scheduler.getToken(storageId);
    const url = new URL(`${this.baseUrl}/bot${token}/deleteMessage`);
    url.searchParams.set('chat_id', chatId.toString());
    url.searchParams.set('message_id', messageId.toString());

    try {
      const response = await this.request(url.toString(), { method: 'POST' }, OPERATIONS.deleteMessage);
      const body = (await response.json()) as { ok: boolean };

      return body.ok;
    } catch (error) {
      this.logger.warn(
        `Could not delete Telegram message ${messageId}: ${error instanceof Error ? error.message : String(error)}`,
      );

      return false;
    }
  }

  private async request(url: string, init: RequestInit | undefined, operation: TelegramOperation): Promise<Response> {
    let response: Response;

    try {
      response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Telegram ${operation.label} request failed: ${message}`);
      throw new TelegramApiError('errors.telegramRequestFailed', {
        operation: { translationKey: operation.key },
      });
    }

    if (!response.ok) {
      const description = await this.extractDescription(response);
      this.logger.error(`Telegram ${operation.label} failed with status ${response.status}`);
      throw new TelegramApiError(
        description ? 'errors.telegramRequestStatusWithDescription' : 'errors.telegramRequestStatus',
        {
          operation: { translationKey: operation.key },
          status: response.status,
          ...(description ? { description } : {}),
        },
      );
    }

    return response;
  }

  private async extractDescription(response: Response): Promise<string> {
    try {
      const payload = (await response.json()) as { description?: string };

      return payload.description ?? '';
    } catch {
      return '';
    }
  }
}
