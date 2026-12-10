import { HttpStatus } from '@nestjs/common';

import { DomainError } from '../domain.error';

export class StorageManagerUnavailableError extends DomainError {
  public readonly status = HttpStatus.INTERNAL_SERVER_ERROR;

  public constructor() {
    super('errors.storageManagerUnavailable');
  }
}
