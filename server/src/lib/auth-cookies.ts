// The admin auth cookies (docs/auth.md#cookies). Access and refresh are HttpOnly; the CSRF cookie
// is readable by the admin app so it can echo it in the X-CSRF-Token header.
import type { CookieOptions, Response } from 'express';

import { env } from '../config/env.js';

import { ACCESS_TOKEN_TTL_SECONDS, REFRESH_TOKEN_TTL_MS } from './tokens.js';

export const ACCESS_COOKIE = 'admin_access';
export const REFRESH_COOKIE = 'admin_refresh';
export const CSRF_COOKIE = 'admin_csrf';
export const CSRF_HEADER = 'x-csrf-token';

const ACCESS_PATH = '/api/v1/admin';
const REFRESH_PATH = '/api/v1/admin/auth/refresh';
const CSRF_PATH = '/';

function base(path: string, httpOnly: boolean): CookieOptions {
  return {
    path,
    httpOnly,
    sameSite: 'strict',
    secure: env.NODE_ENV === 'production',
  };
}

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
  csrfToken: string;
}

export function setAuthCookies(res: Response, tokens: IssuedTokens): void {
  res.cookie(ACCESS_COOKIE, tokens.accessToken, {
    ...base(ACCESS_PATH, true),
    maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000,
  });
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
    ...base(REFRESH_PATH, true),
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
  res.cookie(CSRF_COOKIE, tokens.csrfToken, {
    ...base(CSRF_PATH, false),
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
}

/** Clears each cookie at its own path: a cookie is only cleared when the path matches. */
export function clearAuthCookies(res: Response): void {
  res.clearCookie(ACCESS_COOKIE, base(ACCESS_PATH, true));
  res.clearCookie(REFRESH_COOKIE, base(REFRESH_PATH, true));
  res.clearCookie(CSRF_COOKIE, base(CSRF_PATH, false));
}

/** A cookie value as a string, or null (cookie-parser leaves `req.cookies` untyped). */
export function readCookie(cookies: unknown, name: string): string | null {
  if (typeof cookies !== 'object' || cookies === null) return null;
  const value: unknown = (cookies as Record<string, unknown>)[name];
  return typeof value === 'string' && value !== '' ? value : null;
}
