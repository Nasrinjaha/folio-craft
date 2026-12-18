// Admin auth (docs/auth.md): login with lockout, sessions, refresh rotation with reuse detection,
// logout, password change and expired-session cleanup. Passwords and tokens are never logged.
import type { AuthOwner } from '@my-portfolio/shared';

import type { IssuedTokens } from '../lib/auth-cookies.js';
import { AppError } from '../lib/app-error.js';
import { prisma } from '../lib/prisma.js';
import { hashPassword, needsRehash, verifyDummy, verifyPassword } from '../lib/passwords.js';
import { hashToken, newOpaqueToken, REFRESH_TOKEN_TTL_MS, signAccessToken } from '../lib/tokens.js';

const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

/**
 * Two refreshes racing with the same token (two tabs, or two requests that both got a 401) are
 * normal. A rotated-away token seen within this window of the rotation is refused without
 * deleting the session; later, it's treated as theft.
 */
const REUSE_GRACE_MS = 10 * 1000;

export interface ClientInfo {
  ipAddress: string | null;
  userAgent: string | null;
}

export interface AuthSuccess {
  owner: AuthOwner;
  tokens: IssuedTokens;
}

function invalidPassword(): AppError {
  return new AppError(401, 'INVALID_PASSWORD', 'Invalid password');
}

function invalidRefreshToken(): AppError {
  return new AppError(401, 'INVALID_REFRESH_TOKEN', 'Please log in again');
}

function accountLocked(): AppError {
  return new AppError(423, 'ACCOUNT_LOCKED', 'Too many failed attempts. Try again later.');
}

function isLocked(lockedUntil: Date | null, now: Date): boolean {
  return lockedUntil !== null && lockedUntil > now;
}

/** Counts a failed password. The 5th failure locks the account for 15 minutes and resets the count. */
async function recordFailedPassword(ownerId: number, now: Date): Promise<void> {
  const { failedLoginCount } = await prisma.siteOwner.update({
    where: { id: ownerId },
    data: { failedLoginCount: { increment: 1 } },
    select: { failedLoginCount: true },
  });
  if (failedLoginCount >= MAX_FAILED_LOGINS) {
    await prisma.siteOwner.updateMany({
      where: { id: ownerId, failedLoginCount: { gte: MAX_FAILED_LOGINS } },
      data: { failedLoginCount: 0, lockedUntil: new Date(now.getTime() + LOCKOUT_MS) },
    });
  }
}

function issueTokens(ownerId: number, sessionId: number, refreshToken: string): IssuedTokens {
  return {
    accessToken: signAccessToken({ sub: ownerId, sid: sessionId }),
    refreshToken,
    csrfToken: newOpaqueToken(),
  };
}

/** POST /admin/auth/login */
export async function login(password: string, client: ClientInfo): Promise<AuthSuccess> {
  const now = new Date();
  // The site has a single owner.
  const owner = await prisma.siteOwner.findFirst({
    orderBy: { id: 'asc' },
    select: { id: true, name: true, passwordHash: true, lockedUntil: true },
  });

  if (!owner) {
    await verifyDummy(password); // same timing as a wrong password
    throw invalidPassword();
  }
  if (isLocked(owner.lockedUntil, now)) throw accountLocked();

  if (!(await verifyPassword(owner.passwordHash, password))) {
    await recordFailedPassword(owner.id, now);
    throw invalidPassword();
  }

  const refreshToken = newOpaqueToken();
  const rehashed = needsRehash(owner.passwordHash) ? await hashPassword(password) : null;

  const session = await prisma.$transaction(async (tx) => {
    await tx.siteOwner.update({
      where: { id: owner.id },
      data: {
        failedLoginCount: 0,
        lockedUntil: null,
        ...(rehashed ? { passwordHash: rehashed } : {}),
      },
    });
    return tx.adminSession.create({
      data: {
        ownerId: owner.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_MS),
        lastUsedAt: now,
        ipAddress: client.ipAddress,
        userAgent: client.userAgent?.slice(0, 512) ?? null,
      },
      select: { id: true },
    });
  });

  return {
    owner: { id: owner.id, name: owner.name },
    tokens: issueTokens(owner.id, session.id, refreshToken),
  };
}

/** POST /admin/auth/refresh: rotates the refresh token. A reused, rotated-away token kills the session. */
export async function refresh(rawToken: string | null): Promise<AuthSuccess> {
  if (!rawToken) throw invalidRefreshToken();
  const now = new Date();
  const hash = hashToken(rawToken);

  const session = await prisma.adminSession.findUnique({
    where: { tokenHash: hash },
    select: { id: true, expiresAt: true, owner: { select: { id: true, name: true } } },
  });

  if (session) {
    if (session.expiresAt <= now) throw invalidRefreshToken();

    const nextToken = newOpaqueToken();
    // Only rotates if the token is still current, so two racing refreshes can't both succeed.
    const { count } = await prisma.adminSession.updateMany({
      where: { id: session.id, tokenHash: hash },
      data: {
        tokenHash: hashToken(nextToken),
        previousTokenHash: hash,
        expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_MS),
        lastUsedAt: now,
      },
    });
    if (count === 0) throw invalidRefreshToken();

    return { owner: session.owner, tokens: issueTokens(session.owner.id, session.id, nextToken) };
  }

  // Not current: was it rotated away? Then it has been used twice, a sign it was stolen.
  const rotated = await prisma.adminSession.findUnique({
    where: { previousTokenHash: hash },
    select: { id: true, updatedAt: true },
  });
  if (rotated && now.getTime() - rotated.updatedAt.getTime() > REUSE_GRACE_MS) {
    await prisma.adminSession.deleteMany({ where: { id: rotated.id } });
  }
  throw invalidRefreshToken();
}

/** POST /admin/auth/logout */
export async function logout(sessionId: number): Promise<void> {
  await prisma.adminSession.deleteMany({ where: { id: sessionId } });
}

/** GET /admin/auth/me */
export async function getAuthOwner(ownerId: number): Promise<AuthOwner> {
  const owner = await prisma.siteOwner.findUnique({
    where: { id: ownerId },
    select: { id: true, name: true },
  });
  if (!owner) throw new AppError(401, 'UNAUTHORIZED', 'Please log in');
  return owner;
}

/** PUT /admin/auth/password: needs the current password; every other session is deleted. */
export async function changePassword(
  ownerId: number,
  sessionId: number,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const now = new Date();
  const owner = await prisma.siteOwner.findUnique({
    where: { id: ownerId },
    select: { passwordHash: true, lockedUntil: true },
  });
  if (!owner) throw new AppError(401, 'UNAUTHORIZED', 'Please log in');
  if (isLocked(owner.lockedUntil, now)) throw accountLocked();

  if (!(await verifyPassword(owner.passwordHash, currentPassword))) {
    await recordFailedPassword(ownerId, now);
    throw invalidPassword();
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.$transaction([
    prisma.siteOwner.update({
      where: { id: ownerId },
      data: { passwordHash, failedLoginCount: 0, lockedUntil: null },
    }),
    prisma.adminSession.deleteMany({ where: { ownerId, id: { not: sessionId } } }),
  ]);
}

/** Deletes sessions past `expires_at` (uses the expires_at index). Returns how many were deleted. */
export async function cleanupExpiredSessions(now: Date = new Date()): Promise<number> {
  const { count } = await prisma.adminSession.deleteMany({ where: { expiresAt: { lt: now } } });
  return count;
}

/** Sets the owner's password from the CLI: resets the lockout and signs out every session. */
export async function setOwnerPassword(newPassword: string): Promise<AuthOwner> {
  const owner = await prisma.siteOwner.findFirst({
    orderBy: { id: 'asc' },
    select: { id: true, name: true },
  });
  if (!owner)
    throw new Error('No site owner exists yet. Run the seed first: npm run db:seed -w server');

  const passwordHash = await hashPassword(newPassword);
  await prisma.$transaction([
    prisma.siteOwner.update({
      where: { id: owner.id },
      data: { passwordHash, failedLoginCount: 0, lockedUntil: null },
    }),
    prisma.adminSession.deleteMany({ where: { ownerId: owner.id } }),
  ]);
  return owner;
}
