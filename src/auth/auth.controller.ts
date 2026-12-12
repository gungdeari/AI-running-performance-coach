
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';

import type { Request, Response } from 'express';

import { AuthService } from './auth.service';
import { AuthSessionGuard } from './auth-session.guard';
import { LoginDto } from './dto/login.dto';
import { CurrentUser } from './decorators/current-user.decorator';
import type { AuthenticatedUser } from './auth.types';
import { CsrfGuard } from '../common/guards/csrf.guard';
import { LoginRateLimitGuard } from '../common/guards/login-rate-limit.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private getCookieName(): string {
    return process.env.AUTH_SESSION_COOKIE_NAME || 'rpc_session';
  }

  private getCookieOptions() {
    return {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
    };
  }

  private getToken(request: Request): string | undefined {
    const cookieName = this.getCookieName();

    const cookie = request.headers.cookie
      ?.split(';')
      .map((item) => item.trim())
      .find((item) => item.startsWith(`${cookieName}=`));

    if (!cookie) {
      return undefined;
    }

    return cookie.slice(cookieName.length + 1);
  }

  @UseGuards(LoginRateLimitGuard)
  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.login(
      dto.username,
      dto.password,
    );

    const maxAge = result.expiresAt.getTime() - Date.now();

    response.cookie(this.getCookieName(), result.token, {
      ...this.getCookieOptions(),
      maxAge,
      expires: result.expiresAt,
    });

    return {
      user: result.user,
      csrfToken: result.csrfToken,
      expiresAt: result.expiresAt,
    };
  }

  @UseGuards(AuthSessionGuard, CsrfGuard)
  @Post('logout')
  @HttpCode(200)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = this.getToken(request);

    await this.authService.logout(
      token ? decodeURIComponent(token) : undefined,
    );

    response.clearCookie(
      this.getCookieName(),
      this.getCookieOptions(),
    );

    return {
      success: true,
    };
  }

  @Get('me')
  @UseGuards(AuthSessionGuard)
  getCurrentUser(
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return {
      user,
    };
  }
}