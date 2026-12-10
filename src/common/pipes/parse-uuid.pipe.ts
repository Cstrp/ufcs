import { Injectable, ParseUUIDPipe } from '@nestjs/common';

import { InvalidUuidError } from '../exceptions/errors/invalid-uuid.error';

@Injectable()
export class ParseUuidPipe extends ParseUUIDPipe {
  public constructor() {
    super({ exceptionFactory: () => new InvalidUuidError() });
  }
}
