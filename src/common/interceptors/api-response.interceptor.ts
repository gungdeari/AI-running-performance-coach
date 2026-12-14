import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Response } from 'express';
import { map, Observable } from 'rxjs';

interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

function isPaginatedResult(value: unknown): value is PaginatedResult<unknown> {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  const pagination = candidate.pagination;

  return (
    Array.isArray(candidate.data) &&
    typeof pagination === 'object' &&
    pagination !== null
  );
}

@Injectable()
export class ApiResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const response = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      map((result: unknown) => {
        const meta = {
          timestamp: new Date().toISOString(),
          requestId: response.locals.requestId,
        };

        if (isPaginatedResult(result)) {
          return {
            success: true,
            data: result.data,
            meta: {
              ...meta,
              pagination: result.pagination,
            },
          };
        }

        return {
          success: true,
          data: result ?? null,
          meta,
        };
      }),
    );
  }
}
