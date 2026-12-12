import {
    CanActivate,
    ExecutionContext,
    ForbiddenException,
    Injectable,
} from '@nestjs/common';
  
import { AuthService } from '../../auth/auth.service';
import type { AuthenticatedRequest } from '../../auth/auth.types';
  
@Injectable()
export class CsrfGuard implements CanActivate {
    constructor(private readonly authService: AuthService) {}
  
    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request =
            context.switchToHttp().getRequest<AuthenticatedRequest>();
    
        const session = request.session;
        const csrfToken = request.headers['x-csrf-token'];
    
        if (!session) {
            throw new ForbiddenException('Authenticated session required');
        }
    
        if (typeof csrfToken !== 'string' || !csrfToken) {
            throw new ForbiddenException('CSRF token is required');
        }
    
        const valid = await this.authService.validateCsrfToken(
            session.id,
            csrfToken,
        );
    
        if (!valid) {
            throw new ForbiddenException('Invalid CSRF token');
        }
    
        return true;
    }
  }
  