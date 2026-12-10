import { HttpStatus } from '@nestjs/common';

import { DomainError } from '../domain.error';

export class StorageNameConflictError extends DomainError {
  public readonly status = HttpStatus.CONFLICT;

  public constructor() {
    super('errors.storageNameConflict');
  }
}
