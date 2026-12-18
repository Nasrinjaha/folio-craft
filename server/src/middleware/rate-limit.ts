// Per-IP rate limits (see docs/security.md#rate-limiting). Over the limit, the central error
// handler sends 429 RATE_LIMITED; the limiter adds the RateLimit and Retry-After headers.
import { MemoryStore, rateLimit } from 'express-rate-limit';
import type { RateLimitRequestHandler } from 'express-rate-limit';

import { AppError } from '../lib/app-error.js';

interface RateLimitOptions {
  /** Length of the window in milliseconds. */
  windowMs: number;
  /** Requests allowed per IP in one window. */
  limit: number;
}

export interface RateLimiter {
  middleware: RateLimitRequestHandler;
  /** The limiter's in-memory counts. Counts reset on restart and aren't shared between processes. */
  store: MemoryStore;
}

export function createRateLimit({ windowMs, limit }: RateLimitOptions): RateLimiter {
  const store = new MemoryStore();
  const middleware = rateLimit({
    windowMs,
    limit,
    store,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new AppError(429, 'RATE_LIMITED', 'Too many requests, try again later'));
    },
  });
  return { middleware, store };
}

/** Newsletter sign-up: 5 requests per 10 minutes per IP. */
export const subscribeRateLimit = createRateLimit({ windowMs: 10 * 60 * 1000, limit: 5 });

/** Admin login: 10 attempts per 15 minutes per IP (password guessing; the lockout is per account). */
export const loginRateLimit = createRateLimit({ windowMs: 15 * 60 * 1000, limit: 10 });

/** Token refresh: 30 per 15 minutes per IP (token guessing). */
export const refreshRateLimit = createRateLimit({ windowMs: 15 * 60 * 1000, limit: 30 });

/** Password change: 5 per 15 minutes per IP (guessing the current password). */
export const passwordRateLimit = createRateLimit({ windowMs: 15 * 60 * 1000, limit: 5 });
