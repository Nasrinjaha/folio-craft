// Access JWTs and opaque tokens (docs/auth.md#tokens). Tokens are never logged.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

import jwt from 'jsonwebtoken';

import { env } from '../config/env.js';

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** The only auth role. It's put in the token by this server, never taken from the client. */
export const ADMIN_ROLE = 'ADMIN';

export interface AccessClaims {
  /** Owner id. */
  sub: number;
  /** AdminSession id. */
  sid: number;
  role: string;
}

/** A 15-minute HS256 JWT: sub, sid, role, iss, aud, iat, exp. */
export function signAccessToken({ sub, sid }: { sub: number; sid: number }): string {
  return jwt.sign({ sid, role: ADMIN_ROLE }, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: String(sub),
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
  });
}

/**
 * Verifies the signature (HS256 only, so "none" and RS256 tokens fail), expiry, issuer and
 * audience. Returns the claims, or null for anything invalid.
 */
export function verifyAccessToken(token: string): AccessClaims | null {
  let payload: string | jwt.JwtPayload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    });
  } catch {
    return null;
  }
  if (typeof payload === 'string') return null;

  const sub = Number(payload.sub);
  const sid: unknown = payload.sid;
  const role: unknown = payload.role;
  if (!Number.isInteger(sub) || sub < 1) return null;
  if (typeof sid !== 'number' || !Number.isInteger(sid) || sid < 1) return null;
  if (typeof role !== 'string') return null;
  return { sub, sid, role };
}

/** 32 random bytes, base64url: refresh and CSRF tokens. */
export function newOpaqueToken(): string {
  return randomBytes(32).toString('base64url');
}

/** SHA-256 hex. Only this is stored for refresh tokens. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

/** Constant-time string comparison. */
export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, 'utf8');
  const right = Buffer.from(b, 'utf8');
  return left.length === right.length && timingSafeEqual(left, right);
}
