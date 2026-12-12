import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
    HttpStatus,
    Logger,
} from '@nestjs/common';
  
import type { Request, Response } from 'express';
  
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
    
        let message: string | string[] =
            status >= 500
            ? 'Internal server error'
            : 'Request failed';
    
        if (exception instanceof HttpException && status < 500) {
            const exceptionResponse = exception.getResponse();
    
            if (
            typeof exceptionResponse === 'object' &&
            exceptionResponse !== null &&
            'message' in exceptionResponse
            ) {
            const candidate = exceptionResponse.message;
    
            if (
                typeof candidate === 'string' ||
                (Array.isArray(candidate) &&
                candidate.every((item) => typeof item === 'string'))
            ) {
                message = candidate;
            }
            } else if (typeof exceptionResponse === 'string') {
            message = exceptionResponse;
            }
        }
    
        if (status >= 500) {
            this.logger.error(
            `${request.method} ${request.url} failed`,
            );
        }
    
        response.status(status).json({
            statusCode: status,
            message,
            timestamp: new Date().toISOString(),
            path: request.url,
        });
    }
}  