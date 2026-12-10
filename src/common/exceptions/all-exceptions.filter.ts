import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { I18nService } from '@nestjs/i18n';
import type { NodeResponse } from '@nestjs/platform-node';

import type { NestedTranslation, TranslationArgument } from '../types/translation-argument.type';
import { DomainError } from './domain.error';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  public constructor(private readonly i18n: I18nService) {}

  public catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<NodeResponse>();

    if (exception instanceof DomainError) {
      const message = this.translate(exception.translationKey, exception.translationArgs);

      this.logger.warn(`${exception.name}: ${message}`);
      response.setHeader('Content-Type', 'text/plain; charset=utf-8');
      response.status(exception.status).send(message);
      return;
    }

    if (exception instanceof HttpException) {
      this.handleHttpException(exception, response);
      return;
    }

    const error = exception instanceof Error ? exception : new Error(String(exception));
    this.logger.error(error.message, error.stack);

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).send(this.i18n.translate('errors.internal'));
  }

  private handleHttpException(exception: HttpException, response: NodeResponse): void {
    const status = exception.getStatus();
    const payload = exception.getResponse();

    if (typeof payload === 'string') {
      response.status(status).send(this.localizeFrameworkMessage(status, payload));
      return;
    }

    if (payload && typeof payload === 'object') {
      const body = payload as Record<string, unknown>;

      if (status === HttpStatus.NOT_FOUND && typeof body.message === 'string' && body.message.startsWith('Cannot ')) {
        response.status(status).json({ ...body, message: this.i18n.translate('errors.routeNotFound') });
        return;
      }

      if (status === HttpStatus.TOO_MANY_REQUESTS) {
        response.status(status).json({ ...body, message: this.i18n.translate('errors.tooManyRequests') });
        return;
      }

      if (status === HttpStatus.PAYLOAD_TOO_LARGE) {
        response.status(status).json({ ...body, message: this.i18n.translate('errors.fileTooLarge') });
        return;
      }
    }

    response.status(status).json(payload);
  }

  private localizeFrameworkMessage(status: number, message: string): string {
    if (status === HttpStatus.NOT_FOUND) {
      return this.i18n.translate('errors.routeNotFound');
    }

    if (status === HttpStatus.TOO_MANY_REQUESTS) {
      return this.i18n.translate('errors.tooManyRequests');
    }

    if (status === HttpStatus.PAYLOAD_TOO_LARGE) {
      return this.i18n.translate('errors.fileTooLarge');
    }

    return message;
  }

  private translate(key: string, args: Record<string, TranslationArgument> = {}): string {
    return this.i18n.translate(key, { args: this.resolveArgs(args) });
  }

  private resolveArgs(args: Record<string, TranslationArgument>): Record<string, unknown> {
    return Object.fromEntries(Object.entries(args).map(([key, value]) => [key, this.resolveArg(value)]));
  }

  private resolveArg(value: TranslationArgument): unknown {
    if (typeof value === 'object' && value !== null && 'translationKey' in value) {
      const nested = value as NestedTranslation;

      return this.translate(nested.translationKey, nested.translationArgs);
    }

    return value;
  }
}
