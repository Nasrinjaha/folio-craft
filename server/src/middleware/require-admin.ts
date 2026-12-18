// requireAdmin (docs/auth.md#auth-middleware): runs on every /api/v1/admin route except login and
// refresh. The JWT proves who signed in; the session row proves they're still signed in.
import type { NextFunction, Request, Response } from 'express';

import { AppError } from '../lib/app-error.js';
import { ACCESS_COOKIE, readCookie } from '../lib/auth-cookies.js';
import { prisma } from '../lib/prisma.js';
import { ADMIN_ROLE, verifyAccessToken } from '../lib/tokens.js';

/** lastUsedAt is refreshed at most this often, so a burst of requests doesn't write every time. */
const LAST_USED_RESOLUTION_MS = 60 * 1000;

function unauthorized(): AppError {
  return new AppError(401, 'UNAUTHORIZED', 'Please log in');
}

export async function requireAdmin(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  // 1. A valid HS256 token with our issuer and audience.
  const token = readCookie(req.cookies, ACCESS_COOKIE);
  const claims = token ? verifyAccessToken(token) : null;
  if (!claims) {
    next(unauthorized());
    return;
  }

  // 2. The role comes from the verified token, which only this server signs; never from input.
  if (claims.role !== ADMIN_ROLE) {
    next(new AppError(403, 'FORBIDDEN', 'You do not have access to this'));
    return;
  }

  // 3. The session still exists, hasn't expired and belongs to the token's owner, so logout and
  //    revocation take effect at once.
  const session = await prisma.adminSession.findUnique({
    where: { id: claims.sid },
    select: { id: true, ownerId: true, expiresAt: true, lastUsedAt: true },
  });
  const now = new Date();
  if (!session || session.expiresAt <= now || session.ownerId !== claims.sub) {
    next(unauthorized());
    return;
  }

  // 4. Attach the owner and mark the session as used.
  req.owner = { id: session.ownerId, sessionId: session.id };
  if (now.getTime() - session.lastUsedAt.getTime() >= LAST_USED_RESOLUTION_MS) {
    // updateMany: no error if the session was deleted in between.
    await prisma.adminSession.updateMany({ where: { id: session.id }, data: { lastUsedAt: now } });
  }
  next();
}
