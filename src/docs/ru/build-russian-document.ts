import type { OpenAPIObject } from '@nestjs/swagger';

import { API_TAGS } from '../api-tags';
import type { Operation } from '../document-operations.type';
import { applyErrorResponses } from '../error-responses';
import {
  RU_INFO,
  RU_MULTIPART_PROPERTIES,
  RU_OPERATIONS,
  RU_PARAMETERS,
  RU_SCHEMA_PROPERTIES,
  RU_SERVER_DESCRIPTION,
  RU_SUCCESS_DESCRIPTIONS,
  RU_TAG_NAMES,
} from './ru-translations';

const cloneDocument = (document: OpenAPIObject): OpenAPIObject => JSON.parse(JSON.stringify(document)) as OpenAPIObject;

const baseOperationId = (operationId: string): string => operationId.replace(/\[\d+\]$/, '');

const localizeOperations = (document: OpenAPIObject): void => {
  const paths = document.paths as unknown as Record<string, Record<string, Operation>>;

  for (const methods of Object.values(paths)) {
    for (const operation of Object.values(methods)) {
      if (typeof operation !== 'object' || operation === null || !operation.operationId) {
        continue;
      }

      const operationKey = baseOperationId(operation.operationId);
      const text = RU_OPERATIONS[operationKey];

      if (text) {
        operation.summary = text.summary;

        if (text.description) {
          operation.description = text.description;
        }
      }

      if (Array.isArray(operation.tags)) {
        operation.tags = operation.tags.map((tag) => RU_TAG_NAMES[tag] ?? tag);
      }

      const responses = operation.responses ?? {};

      for (const [status, response] of Object.entries(responses)) {
        const ruText = RU_SUCCESS_DESCRIPTIONS[`${operationKey}:${status}`];

        if (ruText && typeof response === 'object' && response !== null) {
          (response as { description: string }).description = ruText;
        }
      }

      for (const parameter of operation.parameters ?? []) {
        const ruText = RU_PARAMETERS[parameter.name];

        if (ruText) {
          parameter.description = ruText;
        }
      }

      type MultipartRequestBody = {
        content?: Record<string, { schema?: { properties?: Record<string, unknown> } }>;
      };

      const multipart = (operation.requestBody as MultipartRequestBody | undefined)?.content?.['multipart/form-data'];

      for (const [property, details] of Object.entries(multipart?.schema?.properties ?? {})) {
        const ruText = RU_MULTIPART_PROPERTIES[`${operationKey}.${property}` as `${string}.${string}`];

        if (ruText && typeof details === 'object' && details !== null) {
          (details as { description?: string }).description = ruText;
        }
      }
    }
  }
};

const localizeSchemas = (document: OpenAPIObject): void => {
  const schemas = (document.components?.schemas ?? {}) as Record<string, Record<string, unknown>>;

  for (const [name, schema] of Object.entries(schemas)) {
    const properties = (schema.properties ?? {}) as Record<string, Record<string, unknown>>;

    for (const [property, details] of Object.entries(properties)) {
      const ruText = RU_SCHEMA_PROPERTIES[`${name}.${property}` as `${string}.${string}`];

      if (ruText && typeof details === 'object' && details !== null) {
        details['description'] = ruText;
      }
    }
  }
};

export const buildRussianDocument = (document: OpenAPIObject): OpenAPIObject => {
  const russianDocument = cloneDocument(document);

  russianDocument.info.title = RU_INFO.title;
  russianDocument.info.description = RU_INFO.description;
  for (const server of russianDocument.servers ?? []) {
    if (server.description) {
      server.description = RU_SERVER_DESCRIPTION;
    }
  }
  russianDocument.tags = API_TAGS.map((tag) => ({
    name: RU_TAG_NAMES[tag.name] ?? tag.name,
    description: tag.ru,
  }));

  localizeOperations(russianDocument);
  localizeSchemas(russianDocument);
  applyErrorResponses(russianDocument, 'ru', true);

  return russianDocument;
};
