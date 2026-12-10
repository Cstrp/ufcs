import { HttpStatus } from '@nestjs/common';

import { DomainError } from '../domain.error';

export class InvalidPathError extends DomainError {
  public readonly status = HttpStatus.BAD_REQUEST;

  public constructor() {
    super('errors.invalidPath');
  }
}
