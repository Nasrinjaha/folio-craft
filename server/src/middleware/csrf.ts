// Double-submit CSRF check (docs/auth.md#csrf): a state-changing admin request must send the
// admin_csrf cookie's value back in the X-CSRF-Token header. Another site can't read the cookie.
import type { NextFunction, Request, Response } from 'express';

import { AppError } from '../lib/app-error.js';
import { CSRF_COOKIE, CSRF_HEADER, readCookie } from '../lib/auth-cookies.js';
import { safeEqual } from '../lib/tokens.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function requireCsrf(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  const cookie = readCookie(req.cookies, CSRF_COOKIE);
  const header = req.get(CSRF_HEADER);
  if (!cookie || !header || !safeEqual(cookie, header)) {
    next(new AppError(403, 'CSRF_INVALID', 'Invalid or missing CSRF token'));
    return;
  }
  next();
}
