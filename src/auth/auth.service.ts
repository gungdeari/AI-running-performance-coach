import {
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from './auth.types';
import type { AuthenticatedSession } from './auth.types';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  private getAuthConfig() {
    const userId = process.env.AUTH_USER_ID;
    const username = process.env.AUTH_USERNAME;
    const passwordHash = process.env.AUTH_PASSWORD_HASH;
    const ttlDays = Number(process.env.AUTH_SESSION_TTL_DAYS ?? 7);

    if (
      !userId ||
      !username ||
      !passwordHash ||
      !Number.isInteger(ttlDays) ||
      ttlDays <= 0
    ) {
      throw new InternalServerErrorException(
        'Authentication configuration is invalid',
      );
    }

    return { userId, username, passwordHash, ttlDays };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private safeCompare(a: string, b: string): boolean {
    const first = Buffer.from(a);
    const second = Buffer.from(b);

    if (first.length !== second.length) {
      return false;
    }

    return timingSafeEqual(first, second);
  }

  async login(username: string, password: string) {
    const config = this.getAuthConfig();

    const usernameValid = this.safeCompare(username, config.username);

    let passwordValid = false;

    try {
      passwordValid = await argon2.verify(
        config.passwordHash,
        password,
      );
    } catch {
      // Invalid or malformed password hash.
    }

    if (!usernameValid || !passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: config.userId },
      select: {
        id: true,
        name: true,
      },
    });

    if (!user) {
      throw new InternalServerErrorException(
        'Configured authentication user does not exist',
      );
    }

    const token = randomBytes(32).toString('base64url');
    const csrfToken = randomBytes(32).toString('base64url');

    const tokenHash = this.hashToken(token);
    const csrfTokenHash = this.hashToken(csrfToken);

    const expiresAt = new Date(
      Date.now() + config.ttlDays * 24 * 60 * 60 * 1000,
    );

    await this.prisma.authSession.create({
      data: {
        userId: user.id,
        tokenHash,
        csrfTokenHash,
        expiresAt,
      },
    });

    return {
      token,
      csrfToken,
      expiresAt,
      user,
    };
  }

  async validateSession(token: string): Promise<AuthenticatedUser | null> {
    const tokenHash = this.hashToken(token);

    const session = await this.prisma.authSession.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt.getTime() <= Date.now()
    ) {
      return null;
    }

    return session.user;
  }


  async validateSessionContext(
    token: string,
  ): Promise<AuthenticatedSession | null> {
    const tokenHash = this.hashToken(token);

    const session = await this.prisma.authSession.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt.getTime() <= Date.now()
    ) {
      return null;
    }

    return {
      id: session.id,
      user: session.user,
    };
  }

  async validateCsrfToken(
    sessionId: string,
    csrfToken: string,
  ): Promise<boolean> {
    const session = await this.prisma.authSession.findUnique({
      where: { id: sessionId },
      select: {
        csrfTokenHash: true,
        revokedAt: true,
        expiresAt: true,
      },
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt.getTime() <= Date.now()
    ) {
      return false;
    }

    const suppliedHash = this.hashToken(csrfToken);

    return this.safeCompare(
      suppliedHash,
      session.csrfTokenHash,
    );
  }

  async logout(token?: string): Promise<void> {
    if (!token) {
      return;
    }

    const tokenHash = this.hashToken(token);

    await this.prisma.authSession.updateMany({
      where: {
        tokenHash,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }
}