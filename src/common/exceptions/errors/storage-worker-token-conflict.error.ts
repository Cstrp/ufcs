import { HttpStatus } from '@nestjs/common';

import { DomainError } from '../domain.error';

export class StorageWorkerTokenConflictError extends DomainError {
  public readonly status = HttpStatus.CONFLICT;

  public constructor() {
    super('errors.storageWorkerTokenConflict');
  }
}
