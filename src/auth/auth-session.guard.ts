import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import type { AuthenticatedRequest } from './auth.types';

@Injectable()
export class AuthSessionGuard implements CanActivate {
    constructor(private readonly authService: AuthService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request =
            context.switchToHttp().getRequest<AuthenticatedRequest>();

        const cookieName =
            process.env.AUTH_SESSION_COOKIE_NAME || 'rpc_session';

        const cookieHeader = request.headers.cookie;

        const cookie = cookieHeader
            ?.split(';')
            .map((item) => item.trim())
            .find((item) => item.startsWith(`${cookieName}=`));

        const rawToken = cookie?.slice(cookieName.length + 1);

        if (!rawToken) {
            throw new UnauthorizedException('Authentication required');
        }

        let token: string;

        try {
            token = decodeURIComponent(rawToken);
        } catch {
            throw new UnauthorizedException('Invalid session cookie');
        }

        const session =
            await this.authService.validateSessionContext(token);

        if (!session) {
            throw new UnauthorizedException('Session is invalid or expired');
        }

        request.user = session.user;
        request.session = session;

        return true;
    }
}