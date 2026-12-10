import { HttpStatus } from '@nestjs/common';

import type { TranslationArgument } from '../types/translation-argument.type';

export abstract class DomainError extends Error {
  public abstract readonly status: HttpStatus;

  protected constructor(
    public readonly translationKey: string,
    public readonly translationArgs: Record<string, TranslationArgument> = {},
  ) {
    super(translationKey);
    this.name = new.target.name;
  }
}
