# Admin auth API

## Context
The admin area (posts, profile, media…) can't be built until the owner can log in. docs/auth.md already designs it: Argon2id, short-lived access JWT + rotating refresh token in cookies, CSRF, `requireAdmin`. This builds that server side: 5 auth routes, the middleware, env vars, a migration for refresh-reuse detection, and two CLI scripts. No client work. Decisions made with the user: password length **12–128 characters** (per docs, not 72 bytes); reuse detection via a **`previous_token_hash` column**.

## Goal
The site owner can log in, stay logged in via refresh, log out, check their session and change their password. Every later `/api/v1/admin/*` route is protected by `requireAdmin` + CSRF.

## Docs referenced
- docs/auth.md: the whole flow (passwords, tokens, cookies + paths, CSRF, login, middleware, refresh/rotation/reuse, logout, password change, cleanup, error table, hardening).
- docs/database.md: `site_owner` (`password_hash`, `failed_login_count`, `locked_until`), `admin_session` (`token_hash` unique, `expires_at` indexed, `last_used_at`, `ip_address`, `user_agent`); reuse storage TBD → decided here. Note: `site_owner.role` is the owner's **job title** ("Full-stack developer"), not an auth role.
- docs/api.md: auth routes; codes `UNAUTHORIZED`, `INVALID_PASSWORD`, `INVALID_REFRESH_TOKEN` (401), `FORBIDDEN`, `CSRF_INVALID` (403), `ACCOUNT_LOCKED` (423), `RATE_LIMITED` (429); login response `{ owner: { id, name } }`.
- docs/security.md: env validation at startup and `.env.example` in the same change; `JWT_SECRET` ≥ 32 bytes; rate limits via `createRateLimit` placed first in the chain; secrets never logged.
- docs/errors-and-validation.md: Zod at the route boundary with shared schemas, `AppError`, the central handler.
- docs/architecture.md / coding-standards.md: route → middleware → controller → service → Prisma; kebab-case files; server tests with Vitest + Supertest on the `_test` DB.

## Dependencies (new)
`argon2`, `jsonwebtoken` + `@types/jsonwebtoken` (named in auth.md), `cookie-parser` + `@types/cookie-parser`. Versions checked with Context7 at build time.

## Database
Migration `add_admin_session_previous_token_hash`: `admin_session.previous_token_hash TEXT NULL` with a **unique** index (a reuse lookup by hash). Prisma: `previousTokenHash String? @unique @map("previous_token_hash")`. No backfill needed.

## Shared
| File | Create / Change | What |
| ---- | --------------- | ---- |
| shared/src/validators/auth.ts | Create | `passwordSchema` (string, 12–128 chars, not trimmed). `loginBodySchema { password }` (1–128, so the length rule doesn't leak and old passwords still work). `changePasswordBodySchema { currentPassword (1–128), newPassword: passwordSchema }`, refined so the new one differs. |
| shared/src/auth.ts | Create | `AuthOwner { id, name }`, `AuthResult { owner: AuthOwner }`. |
| shared/src/index.ts | Change | Export both. |

## Server
| File | Create / Change | What |
| ---- | --------------- | ---- |
| server/src/config/env.ts | Change | Add `JWT_SECRET` (≥ 32 bytes, `Buffer.byteLength`), `JWT_ISSUER`, `JWT_AUDIENCE` (non-empty), `ADMIN_PATH` (`/` + ≥ 12 of `[A-Za-z0-9_-]`). A bad or missing value fails startup with the existing message. |
| server/.env.example | Change | The 4 variables with comments (`openssl rand -base64 48` for the secret; issuer/audience examples). |
| server/test/load-test-env.ts | Change | Fixed **test-only** defaults for the 4 variables, so `.env.test` still needs only `DATABASE_URL`. |
| server/src/lib/passwords.ts | Create | `hashPassword` (Argon2id, m=19456 KiB, t=2, p=1), `verifyPassword`, `needsRehash`. |
| server/src/lib/tokens.ts | Create | `signAccessToken({ sub, sid })` (HS256, 15 min, `role: "ADMIN"`, iss, aud). `verifyAccessToken` (`algorithms: ['HS256']`, issuer, audience; returns typed claims or throws). `newOpaqueToken()` (32 random bytes, base64url) for refresh and CSRF. `hashToken()` (SHA-256 hex). `safeEqual()` (`timingSafeEqual`). |
| server/src/lib/auth-cookies.ts | Create | Names `admin_access` (path `/api/v1/admin`, 15 min), `admin_refresh` (path `/api/v1/admin/auth/refresh`, 7 days), `admin_csrf` (path `/`, not HttpOnly, 7 days). All `SameSite=Strict`, `Secure` only when `NODE_ENV=production`. `setAuthCookies` / `clearAuthCookies` (clears each at its own path). |
| server/src/types/express.d.ts | Create | `Request.owner?: { id: number; sessionId: number }`. |
| server/src/middleware/require-admin.ts | Create | Cookie → `verifyAccessToken` (missing / expired / invalid → 401 `UNAUTHORIZED`). Then `claims.role !== 'ADMIN'` → 403 `FORBIDDEN`. Load the session by `sid` with its owner: missing, expired or `ownerId !== sub` → 401. Set `req.owner`; update `lastUsedAt` (at most once a minute, to avoid a write per request). |
| server/src/middleware/csrf.ts | Create | `requireCsrf`: for POST/PUT/PATCH/DELETE, header `X-CSRF-Token` must equal the `admin_csrf` cookie (`safeEqual`) → else 403 `CSRF_INVALID`. GET/HEAD/OPTIONS pass. |
| server/src/middleware/rate-limit.ts | Change | `loginRateLimit` 10 / 15 min, `refreshRateLimit` 30 / 15 min, `passwordRateLimit` 5 / 15 min (per IP). |
| server/src/services/auth.ts | Create | **login:** load the single owner. If `lockedUntil > now` → 423 `ACCOUNT_LOCKED`. Verify (and run a dummy verify when there's no owner, so timing matches). On failure, an atomic increment; the 5th failure sets `lockedUntil = now + 15 min` and resets the count; always 401 `INVALID_PASSWORD` "Invalid password". On success: reset the counters, re-hash if the parameters are old, and create a session (`tokenHash`, `expiresAt = now + 7d`, ip, user agent). Returns the owner + tokens. **refresh:** hash → find a live session by `tokenHash`; rotate with `updateMany where tokenHash = old` (race-safe), setting `previousTokenHash = old`, the new hash and `expiresAt = now + 7d`; new access + CSRF tokens. If not found but it matches some session's `previousTokenHash` → **delete that session** + 401 `INVALID_REFRESH_TOKEN`; otherwise 401. **logout(sessionId)**, **me(ownerId)**. **changePassword:** verify the current password (failures count toward lockout, and the lockout applies); hash the new one; then in a transaction save it and `deleteMany` the other sessions. **cleanupExpiredSessions(now)** → the deleted count. |
| server/src/controllers/auth.ts | Create | Thin: call the service, set or clear cookies, `{ success, data }`. Logout clears the cookies even if the session is already gone. |
| server/src/routes/admin/auth.ts | Create | `POST /login` (loginRateLimit, validate). `POST /refresh` (refreshRateLimit, requireCsrf). `POST /logout` (requireAdmin, requireCsrf). `GET /me` (requireAdmin). `PUT /password` (passwordRateLimit, requireAdmin, requireCsrf, validate). |
| server/src/routes/admin/index.ts | Create | `adminRouter`: sets `X-Robots-Tag: noindex` on every response; mounts `/auth`. Later admin resources will mount here behind `requireAdmin` + `requireCsrf`. |
| server/src/routes/index.ts, server/src/app.ts | Change | Mount `/admin`; `cookie-parser` before routes. |
| server/src/scripts/cleanup-sessions.ts | Create | Runs `cleanupExpiredSessions`, logs the count, exits. `npm run auth:cleanup -w server` (`node --env-file=.env` on the build, `tsx` in dev). |
| server/src/scripts/set-admin-password.ts | Create | auth.md's "CLI command": reads the password **twice from the TTY, hidden**, validates `passwordSchema`, hashes it, resets the lockout and deletes all sessions. `npm run admin:set-password -w server`. Needed because the seed's hash can never log in. |
| server/package.json | Change | Dependencies + the 2 scripts. |
| docs (auth.md, database.md, security.md, api.md) | Change | auth.md: cookie and header names decided; `previous_token_hash`; role = JWT claim + the session's owner (no auth-role column); sliding 7-day refresh; CLI scripts; **scheduling cleanup** (cron example `0 * * * *  npm run auth:cleanup -w server`, or the host's scheduler). database.md: the column + index, reuse no longer TBD. security.md: env table "Yes", rate limits filled in, `X-CSRF-Token`. api.md: `/me`, `/password`, `/refresh` examples. |

## Open questions
- **Role check vs docs:** auth.md says "check role from the verified token *and the database*", but `site_owner.role` is the job title, not an auth role. The server checks the JWT `role` claim (which it signs itself) and that the session belongs to `sub`. Adding a real auth-role column is a schema change for later, if ever needed. I'll note this in auth.md.
- **Refresh expiry is sliding** (each rotation gives another 7 days). An absolute cap (for example 30 days from login) isn't in the docs; say if you want one.
- **CSRF on `/refresh`:** required (the CSRF cookie lives at `/` for 7 days, so the client always has it). Login is exempt: there's no cookie yet, and SameSite=Strict + a JSON body cover it.
- **Rate limits** (10 / 30 / 5 per 15 min) fill the TBDs in security.md. Counts are in memory per process, as for subscribers.
- **Tests:** create-feature doesn't write tests; the QA list below is ready for a test step.

## QA Scenarios
1. **Happy path:** `admin:set-password` → `POST /admin/auth/login { password }` → 200 `{ owner: { id, name } }`, three `Set-Cookie`s with the right paths and flags. `GET /admin/auth/me` → 200. `POST /admin/auth/logout` with `X-CSRF-Token` → 200, cookies cleared, the session row is gone, `/me` → 401.
2. **Auth boundary:** no cookie / tampered JWT / a token signed `alg: none` or RS256 / wrong `iss` or `aud` / expired → 401 `UNAUTHORIZED`. A valid JWT whose session was deleted (logout elsewhere) → 401 immediately.
3. **Lockout + rate limit:** 4 wrong passwords → 401 `INVALID_PASSWORD` each (same body); the 5th → 401 and `locked_until` set; then even the correct password → 423 `ACCOUNT_LOCKED` until 15 min pass. The 11th login attempt in 15 min from one IP → 429 + `Retry-After`.
4. **Refresh rotation / reuse:** refresh with R1 → 200, new R2 (DB `token_hash = H(R2)`, `previous_token_hash = H(R1)`). Replay R1 → 401 `INVALID_REFRESH_TOKEN` **and the session is deleted**, so R2 now fails too. An unknown token → 401, no deletes.
5. **CSRF / role:** logout or password change without the header, or with a mismatched one → 403 `CSRF_INVALID`. A JWT with `role: "EDITOR"` (signed with the test secret) → 403 `FORBIDDEN`.
6. **Validation / password change:** `{ password: "" }` → 400. `PUT /password` with an 11-char new password → 400 with a field error; a wrong current password → 401 (counts toward lockout); success → 200, other sessions deleted, the current one kept. **Startup:** `JWT_SECRET` of 16 bytes → the server refuses to start with a clear message. `auth:cleanup` deletes only rows with `expires_at < now()`.

## Verification
`npx prisma migrate dev` (creates the migration), `npm run typecheck`, `npm run lint`, existing `npm test -w server` still passes. Then manually: `npm run admin:set-password -w server`, and walk QA 1–6 with `curl -c/-b cookies.txt` against `localhost:4000/api/v1/admin/auth/*`.
