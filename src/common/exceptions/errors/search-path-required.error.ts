import { HttpStatus } from '@nestjs/common';

import { DomainError } from '../domain.error';

export class SearchPathRequiredError extends DomainError {
  public readonly status = HttpStatus.UNPROCESSABLE_ENTITY;

  public constructor() {
    super('errors.searchPathRequired');
  }
}
