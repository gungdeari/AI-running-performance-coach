import {
    CanActivate,
    ExecutionContext,
    Injectable,
    HttpException,
    HttpStatus,
} from '@nestjs/common';
  
import type { Request, Response } from 'express';
import { RateLimiterService } from '../security/rate-limiter.service';
  
@Injectable()
export class LoginRateLimitGuard implements CanActivate {
    constructor(
      private readonly rateLimiter: RateLimiterService,
    ) {}
  
    canActivate(context: ExecutionContext): boolean {
      const http = context.switchToHttp();
      const request = http.getRequest<Request>();
      const response = http.getResponse<Response>();
  
      const ip = request.ip || request.socket.remoteAddress || 'unknown';
  
      const result = this.rateLimiter.consume(`login:${ip}`);
  
      response.setHeader(
        'X-RateLimit-Remaining',
        String(result.remaining),
      );
  
      if (!result.allowed) {
        response.setHeader(
          'Retry-After',
          String(result.retryAfterSeconds),
        );
  
        throw new HttpException(
          'Too many login attempts. Please try again later.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
  
      return true;
    }
}  