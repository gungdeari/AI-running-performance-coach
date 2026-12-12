import { Injectable } from '@nestjs/common';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

@Injectable()
export class RateLimiterService {
  private readonly entries = new Map<string, RateLimitEntry>();

    consume(key: string): {
        allowed: boolean;
        remaining: number;
        retryAfterSeconds: number;
    } {
    const now = Date.now();

    const max = Number(process.env.AUTH_RATE_LIMIT_MAX ?? 5);
    const windowMs = Number(
        process.env.AUTH_RATE_LIMIT_WINDOW_MS ?? 60000,
    );

    if (
      !Number.isInteger(max) ||
      max < 1 ||
      !Number.isInteger(windowMs) ||
      windowMs < 1000
    ) {
      throw new Error('Invalid rate limiter configuration');
    }

    let entry = this.entries.get(key);

    if (!entry || entry.resetAt <= now) {
        entry = {
            count: 0,
            resetAt: now + windowMs,
        };
    }

    if (entry.count >= max) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((entry.resetAt - now) / 1000),
        ),
      };
    }

    entry.count += 1;
    this.entries.set(key, entry);

    return {
      allowed: true,
      remaining: max - entry.count,
      retryAfterSeconds: 0,
    };
  }
}