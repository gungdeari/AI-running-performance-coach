import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthSessionGuard } from './auth-session.guard';
import { CsrfGuard } from '../common/guards/csrf.guard';
import { LoginRateLimitGuard } from '../common/guards/login-rate-limit.guard';
import { RateLimiterService } from '../common/security/rate-limiter.service';

@Module({
    imports: [PrismaModule],
    controllers: [AuthController],
    providers: [
        AuthService,
        AuthSessionGuard,
        CsrfGuard,
        LoginRateLimitGuard,
        RateLimiterService,
    ],
    exports: [
        AuthService,
        AuthSessionGuard,
        CsrfGuard,
        RateLimiterService,
    ],
})
export class AuthModule {}