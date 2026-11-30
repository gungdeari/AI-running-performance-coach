import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthenticatedRequest } from './auth.types';
  
@Injectable()
export class AuthSessionGuard implements CanActivate {
    constructor(private readonly authService: AuthService) {}
  
    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    
        const cookieName =
            process.env.AUTH_SESSION_COOKIE_NAME || 'rpc_session';
    
        const cookieHeader = request.headers.cookie;
    
        const token = cookieHeader
            ?.split(';')
            .map((cookie) => cookie.trim())
            .find((cookie) => cookie.startsWith(`${cookieName}=`))
            ?.slice(cookieName.length + 1);
    
        if (!token) {
            throw new UnauthorizedException('Authentication required');
        }
    
        const user = await this.authService.validateSession(
            decodeURIComponent(token),
        );
    
        if (!user) {
            throw new UnauthorizedException('Session is invalid or expired');
        }
    
        request.user = user;
    
        return true;
    }
}