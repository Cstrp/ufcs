import { HttpStatus } from '@nestjs/common';

import { DomainError } from '../domain.error';

export class FileNotFoundError extends DomainError {
  public readonly status = HttpStatus.NOT_FOUND;

  public constructor() {
    super('errors.fileNotFound');
  }
}
