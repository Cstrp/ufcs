import { HttpStatus } from '@nestjs/common';

import { TranslationArgument } from '../../types';
import { DomainError } from '../domain.error';

export class TelegramApiError extends DomainError {
  public readonly status = HttpStatus.BAD_GATEWAY;

  public constructor(translationKey: string, translationArgs: Record<string, TranslationArgument> = {}) {
    super('errors.telegramApi', {
      message: { translationKey, translationArgs },
    });
  }
}
