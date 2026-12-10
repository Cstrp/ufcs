import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NodeResponse } from '@nestjs/platform-node';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';

import type { OpenAPIObject } from '@nestjs/swagger';
import { API_TAGS } from './api-tags';
import { applyErrorResponses } from './error-responses';
import { buildRussianDocument } from './ru/build-russian-document';

export const DOCS_PATH = 'api/v1/docs';
export const DOCS_RU_PATH = 'api/v1/docs/ru';
export const OPENAPI_PATH = 'api/v1/openapi.json';
export const OPENAPI_RU_PATH = 'api/v1/openapi.ru.json';

export const setupDocumentation = (app: INestApplication, configService: ConfigService): void => {
  const port = configService.get<number>('port') ?? 3000;

  const config = new DocumentBuilder()
    .setTitle('ufcs API')
    .setDescription(
      'Open backend API for ufcs: storages, storage workers, folders and Telegram-backed files. There is no ' +
        'authentication — isolate the service at the network or reverse-proxy level.\n\n' +
        'Error bodies are plain text localized to the request locale (`Accept-Language: en | ru`).\n\n' +
        'Русская версия: [API reference (RU)](/api/v1/docs/ru) · [OpenAPI (RU)](/api/v1/openapi.ru.json)',
    )
    .setVersion('1.0.0')
    .addServer(`http://localhost:${port}`, 'Local development')
    .addTag('storages', API_TAGS[0].en)
    .addTag('storage-workers', API_TAGS[1].en)
    .addTag('files', API_TAGS[2].en)
    .addTag('health', API_TAGS[3].en)
    .build();

  const document = SwaggerModule.createDocument(app, config);
  applyErrorResponses(document, 'en');
  const russianDocument = buildRussianDocument(document);

  const serveJson =
    (payload: OpenAPIObject) =>
    (_request: unknown, response: NodeResponse): void => {
      response.json(payload);
    };

  // The Russian reference is registered first: the EN mount would otherwise swallow its subpath.
  app.use(
    `/${DOCS_RU_PATH}`,
    apiReference({ theme: 'default', pageTitle: 'Справочник API ufcs', content: russianDocument }),
  );
  app.use(`/${OPENAPI_RU_PATH}`, serveJson(russianDocument));
  app.use(`/${DOCS_PATH}`, apiReference({ theme: 'default', pageTitle: 'ufcs API Reference', content: document }));
  app.use(`/${OPENAPI_PATH}`, serveJson(document));
};
