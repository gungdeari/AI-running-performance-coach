import {
    CanActivate,
    ExecutionContext,
    ForbiddenException,
    Injectable,
    InternalServerErrorException,
} from '@nestjs/common';
  
import type { Request } from 'express';
  
@Injectable()
export class OriginGuard implements CanActivate {
    private readonly safeMethods = new Set([
      'GET',
      'HEAD',
      'OPTIONS',
    ]);
  
    canActivate(context: ExecutionContext): boolean {
        const request = context.switchToHttp().getRequest<Request>();
    
        if (this.safeMethods.has(request.method.toUpperCase())) {
            return true;
        }
    
        const configuredOrigins = process.env.AUTH_ALLOWED_ORIGIN
            ?.split(',')
            .map((origin) => origin.trim())
            .filter(Boolean);
    
        if (!configuredOrigins?.length) {
            throw new InternalServerErrorException(
            'AUTH_ALLOWED_ORIGIN is not configured',
            );
        }
    
        const origin = request.headers.origin;
    
        if (!origin || !configuredOrigins.includes(origin)) {
            throw new ForbiddenException('Request origin is not allowed');
        }
    
        return true;
    }
}  