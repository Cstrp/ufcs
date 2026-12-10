import type { OpenAPIObject } from '@nestjs/swagger';

import { catalogText, type Locale } from './catalog-text';

interface ErrorEntry {
  readonly status: number;
  readonly key: string;
  readonly args?: Record<string, string>;
  readonly json?: boolean;
}

type Operation = { operationId?: string; responses?: Record<string, unknown> };

const UPLOAD_OPERATION_IDS = new Set(['FilesController_upload', 'FilesController_uploadTo']);

const TELEGRAM_ARGS = { message: 'Request failed' };

const OPERATION_ERRORS: Record<string, ReadonlyArray<ErrorEntry>> = {
  StoragesController_create: [
    { status: 409, key: 'errors.storageNameConflict' },
    { status: 409, key: 'errors.storageChatIdConflict' },
  ],
  StoragesController_get: [{ status: 404, key: 'errors.storageNotFound' }],
  StoragesController_delete: [{ status: 404, key: 'errors.storageNotFound' }],
  StorageWorkersController_create: [
    { status: 404, key: 'errors.storageNotFound' },
    { status: 409, key: 'errors.storageWorkerNameConflict' },
    { status: 409, key: 'errors.storageWorkerTokenConflict' },
  ],
  StorageWorkersController_hasStorageWorkers: [{ status: 404, key: 'errors.storageNotFound' }],
  FilesController_createFolder: [
    { status: 404, key: 'errors.storageNotFound' },
    { status: 409, key: 'errors.fileAlreadyExists' },
    { status: 422, key: 'errors.invalidPath' },
    { status: 422, key: 'errors.invalidFolderName' },
  ],
  FilesController_upload: [
    { status: 400, key: 'errors.fileRequired' },
    { status: 404, key: 'errors.storageNotFound' },
    { status: 409, key: 'errors.storageWithoutWorkers' },
    { status: 422, key: 'errors.invalidPath' },
    { status: 502, key: 'errors.telegramApi', args: TELEGRAM_ARGS },
  ],
  FilesController_uploadTo: [
    { status: 400, key: 'errors.fileRequired' },
    { status: 404, key: 'errors.storageNotFound' },
    { status: 409, key: 'errors.fileAlreadyExists' },
    { status: 409, key: 'errors.storageWithoutWorkers' },
    { status: 422, key: 'errors.invalidPath' },
    { status: 502, key: 'errors.telegramApi', args: TELEGRAM_ARGS },
  ],
  FilesController_listDirectory: [
    { status: 404, key: 'errors.storageNotFound' },
    { status: 422, key: 'errors.invalidPath' },
  ],
  FilesController_download: [
    { status: 404, key: 'errors.storageNotFound' },
    { status: 404, key: 'errors.fileNotFound' },
    { status: 500, key: 'errors.fileDownloadFailed' },
    { status: 502, key: 'errors.telegramApi', args: TELEGRAM_ARGS },
  ],
  FilesController_search: [
    { status: 404, key: 'errors.storageNotFound' },
    { status: 422, key: 'errors.searchPathRequired' },
    { status: 422, key: 'errors.invalidPath' },
  ],
  FilesController_delete: [
    { status: 404, key: 'errors.storageNotFound' },
    { status: 404, key: 'errors.fileNotFound' },
    { status: 422, key: 'errors.invalidPath' },
  ],
};

const STATUS_DESCRIPTIONS: Record<Locale, Record<number, string>> = {
  en: {
    400: 'Bad request',
    404: 'Not found',
    409: 'Conflict',
    413: 'Payload too large',
    422: 'Unprocessable content',
    429: 'Too many requests',
    500: 'Internal server error',
    502: 'Bad gateway',
  },
  ru: {
    400: 'Некорректный запрос',
    404: 'Не найдено',
    409: 'Конфликт',
    413: 'Файл слишком большой',
    422: 'Некорректные данные',
    429: 'Слишком много запросов',
    500: 'Внутренняя ошибка',
    502: 'Ошибка шлюза',
  },
};

const JSON_ERROR_SCHEMA = {
  type: 'object',
  properties: {
    statusCode: { type: 'integer', example: 404 },
    message: { type: 'string' },
    error: { type: 'string' },
  },
} as const;

const JSON_ERRORS: ReadonlyArray<ErrorEntry> = [
  { status: 404, key: 'errors.routeNotFound', json: true },
  { status: 429, key: 'errors.tooManyRequests', json: true },
];

const buildResponse = (locale: Locale, entries: ReadonlyArray<ErrorEntry>): Record<string, unknown> => {
  const textEntries = entries.filter((entry) => !entry.json);
  const jsonEntries = entries.filter((entry) => entry.json);
  const content: Record<string, unknown> = {};

  if (textEntries.length > 0) {
    content['text/plain'] = {
      schema: { type: 'string' },
      examples: Object.fromEntries(
        textEntries.map((entry) => [entry.key, { value: catalogText(locale, entry.key, entry.args) }]),
      ),
    };
  }

  if (jsonEntries.length > 0) {
    content['application/json'] = {
      schema: JSON_ERROR_SCHEMA,
      examples: Object.fromEntries(
        jsonEntries.map((entry) => [
          entry.key,
          {
            value: {
              statusCode: entry.status,
              message: catalogText(locale, entry.key, entry.args),
            },
          },
        ]),
      ),
    };
  }

  return {
    description: STATUS_DESCRIPTIONS[locale][entries[0]?.status ?? 500] ?? 'Error',
    content,
  };
};

export const applyErrorResponses = (document: OpenAPIObject, locale: Locale, overwriteExisting = false): void => {
  const paths = document.paths as unknown as Record<string, Record<string, Operation>>;

  for (const methods of Object.values(paths)) {
    for (const operation of Object.values(methods)) {
      if (typeof operation !== 'object' || operation === null || !operation.operationId) {
        continue;
      }

      const entries: ErrorEntry[] = [...(OPERATION_ERRORS[operation.operationId] ?? [])];

      entries.push(...JSON_ERRORS);

      if (UPLOAD_OPERATION_IDS.has(operation.operationId)) {
        entries.push({ status: 413, key: 'errors.fileTooLarge', json: true });
      }

      entries.push({ status: 500, key: 'errors.internal' });

      const responses = overwriteExisting ? {} : ((operation.responses ?? {}) as Record<string, unknown>);

      for (const status of new Set(entries.map((entry) => entry.status))) {
        if (status in responses) {
          continue;
        }

        responses[status] = buildResponse(
          locale,
          entries.filter((entry) => entry.status === status),
        );
      }

      operation.responses = responses;
    }
  }
};
