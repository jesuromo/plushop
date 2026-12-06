import { ArgumentsHost, Catch, HttpException, Logger } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { Request } from 'express';

/**
 * Logs the client errors (4xx) with the request that caused them, and answers exactly as Nest does.
 * Server errors are not logged here: they already are, with their cause, where they happen.
 */
@Catch(HttpException)
export class HttpExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger('HttpError');

  override catch(exception: HttpException, host: ArgumentsHost): void {
    const status = exception.getStatus();
    if (status >= 400 && status < 500) {
      const { method, path } = host.switchToHttp().getRequest<Request>();
      this.logger.warn(`${method} ${path} ${status}: ${describe(exception)}`);
    }
    super.catch(exception, host);
  }
}

/** The messages of the exception. A validation error carries one per invalid field (names, never values). */
function describe(exception: HttpException): string {
  const body = exception.getResponse();
  const message = typeof body === 'object' ? (body as { message?: unknown }).message : body;
  if (Array.isArray(message)) return message.join(', ');
  return typeof message === 'string' ? message : exception.message;
}
