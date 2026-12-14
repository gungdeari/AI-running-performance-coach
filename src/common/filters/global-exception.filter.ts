import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';

import type { Request, Response } from 'express';

function getErrorCode(status: number): string {
  const codes: Record<number, string> = {
    400: 'BAD_REQUEST',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    405: 'METHOD_NOT_ALLOWED',
    409: 'CONFLICT',
    413: 'PAYLOAD_TOO_LARGE',
    415: 'UNSUPPORTED_MEDIA_TYPE',
    422: 'UNPROCESSABLE_ENTITY',
    429: 'TOO_MANY_REQUESTS',
  };

  if (status >= 500) {
    return 'INTERNAL_SERVER_ERROR';
  }

  return codes[status] ?? 'REQUEST_FAILED';
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    let message = status >= 500 ? 'Internal server error' : 'Request failed';

    let details: string[] = [];

    if (exception instanceof HttpException && status < 500) {
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null
      ) {
        const candidate = exceptionResponse as Record<string, unknown>;

        if (Array.isArray(candidate.message)) {
          message = 'Validation failed';
          details = candidate.message.filter(
            (item): item is string => typeof item === 'string',
          );
        } else if (typeof candidate.message === 'string') {
          message = candidate.message;
        }
      }
    }

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.originalUrl} failed`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    response.status(status).json({
      success: false,
      error: {
        code:
          status === 400 && details.length
            ? 'VALIDATION_ERROR'
            : getErrorCode(status),
        message,
        details,
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: response.locals.requestId,
        path: request.originalUrl,
      },
    });
  }
}
