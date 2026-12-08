# Auth

Auth protects one thing: the owner's admin area, behind the secret route (`ADMIN_PATH`). There are no customer accounts and no public signup.

- Visitors read the public site without any token.
- The only person who logs in is the site owner, whose role is `ADMIN`.
- Auth is JWT-based and follows current OWASP guidance.

See [database.md](database.md) for the `site_owner` and `admin_session` tables and [architecture.md](architecture.md) for where middleware lives.

## Owner account

The owner's account is created once, by the seed script or a CLI command that reads the password from the terminal (never from an argument or a file). The same command can reset a forgotten password. An email reset flow is TBD.

## Passwords

- Hashed with **Argon2id** and stored in `site_owner.password_hash` as the standard encoded string (`$argon2id$v=19$m=...,t=...,p=...$salt$hash`), so the parameters travel with the hash. The plain password is never stored or logged.
- Parameters: at least the OWASP minimum (memory 19 MiB, 2 iterations, parallelism 1). They can be raised later; on a successful login, a hash made with older parameters is re-hashed and saved.
- Verified with the library's verify function (e.g. `argon2.verify`), which compares in constant time.
- At least 12 characters, at most 128, so a huge input can't be used to make hashing slow. Argon2id has no 72-byte limit like bcrypt.

## Tokens

| Token         | Format                                  | Lifetime   | Stored on the server                                  |
| ------------- | --------------------------------------- | ---------- | ----------------------------------------------------- |
| Access token  | JWT, HS256, signed with `JWT_SECRET`    | 15 minutes | Not stored; points to its session through `sid`.      |
| Refresh token | Random 32 bytes                         | 7 days     | SHA-256 hash in `admin_session.token_hash`, with `expires_at`. |

Access token claims: `sub` (owner id), `sid` (session id), `role` (`"ADMIN"`), `iss`, `aud`, `iat`, `exp` (15 minutes after `iat`).

`JWT_SECRET` is at least 32 random bytes, read from the environment.

## Cookies

Both tokens are set by the server as cookies. They are never put in `localStorage` or made readable by JavaScript.

| Cookie                       | Holds          | Flags                                   | Path                       |
| ---------------------------- | -------------- | --------------------------------------- | -------------------------- |
| `admin_access` (proposed)    | Access token   | `HttpOnly`, `Secure`, `SameSite=Strict` | `/api/v1/admin`               |
| `admin_refresh` (proposed)   | Refresh token  | `HttpOnly`, `Secure`, `SameSite=Strict` | `/api/v1/admin/auth/refresh`  |
| `admin_csrf` (proposed)      | CSRF token     | `Secure`, `SameSite=Strict`, readable by JavaScript | `/`             |

Cookie names are not decided yet; the names above are proposals.

The browser sends the cookies automatically on every admin request. The React client uses `fetch` with `credentials: "include"`.

### CSRF

State-changing admin requests (`POST`, `PUT`, `PATCH`, `DELETE`) also send the CSRF token in a header (double-submit pattern; header name TBD, e.g. `X-CSRF-Token`). The server checks that the header matches the CSRF cookie.

Because the refresh cookie's path is `/api/v1/admin/auth/refresh`, also set `admin_refresh` to be cleared at that same path; a cookie is only cleared when the path matches.

## Login flow

The password page on the secret route submits to `POST /api/v1/admin/auth/login`.

1. Validate `{ password }` with Zod.
2. If `site_owner.locked_until` is in the future, refuse.
3. Verify the password against the Argon2id hash.
   - On failure, increase `failed_login_count`. At 5 failures, set `locked_until` 15 minutes ahead.
   - Every failure gets the same generic "Invalid password" response.
   - The route is also rate-limited per IP.
4. On success:
   - reset `failed_login_count`,
   - create an `admin_session` row,
   - set the access, refresh and CSRF cookies.

## Auth middleware

`requireAdmin` (in `server/src/middleware`) runs on every `/api/v1/admin/*` route except login and refresh.

1. Read the access token cookie and verify it with `jsonwebtoken`, pinning `algorithms: ["HS256"]` and checking `iss` and `aud`. A missing, expired or invalid token gets `401`.
2. Load the `admin_session` for the `sid` claim. If it has been deleted or has expired, the token is revoked: `401`. This makes logout take effect immediately, without waiting for the access token to expire.
3. Check `role === "ADMIN"` from the verified token and the database, never from anything the client sends. Anything else gets `403`.
4. Attach `req.owner = { id, sessionId }` and update `last_used_at`.

Every admin query then puts `req.owner.id` in its `WHERE` clause.

## Refresh and logout

### `POST /api/v1/admin/auth/refresh`

1. Hash the refresh cookie and find a matching session that has not expired.
2. Rotate: issue a new refresh token, store its hash, and issue a new access token.
3. If a refresh token arrives that was already rotated away (a sign it was stolen), delete the session so the owner has to log in again.

Detecting a rotated-away token needs the server to remember previous token hashes for the session (for example a `previous_token_hash` column or a token-family table). How that is stored is TBD.

### Logout

`POST /api/v1/admin/auth/logout` deletes the session row and clears all auth cookies.

### Password change

Requires the current password. On success it deletes every other session.

### Cleanup

A periodic job deletes expired sessions (using the `admin_session (expires_at)` index).

## Error responses

| Status | When                                                                                                    | Body                 |
| ------ | ------------------------------------------------------------------------------------------------------- | -------------------- |
| `400`  | Request body fails Zod validation.                                                                      | Validation errors    |
| `401`  | Wrong password; missing, expired or invalid access token; session deleted or expired; invalid refresh token. | Generic message   |
| `403`  | Valid session, but the role is not `ADMIN`; CSRF token missing or wrong.                                | Generic message      |
| `423`  | Account locked (`locked_until` in the future).                                                          | `ACCOUNT_LOCKED`     |
| `429`  | Per-IP rate limit hit.                                                                                  | Generic message, `Retry-After` header |
| `404`  | Admin record outside the owner's scope, same as a missing record.                                       | Not found            |

Bodies use the standard error shape and codes in [api.md](api.md#response-shape).

## End-to-end sequence

```
Browser                                   Server                               Postgres
   │                                         │                                     │
   │ 1. POST /api/v1/admin/auth/login        │                                     │
   │    { password }                         │                                     │
   │────────────────────────────────────────▶│ check locked_until, argon2.verify   │
   │                                         │────────────────────────────────────▶│
   │                                         │ insert admin_session (token_hash)   │
   │                                         │────────────────────────────────────▶│
   │◀────────────────────────────────────────│ Set-Cookie: access, refresh, csrf   │
   │                                         │                                     │
   │ 2. PUT /api/v1/admin/posts/12           │                                     │
   │    Cookie: access   X-CSRF-Token        │                                     │
   │────────────────────────────────────────▶│ verify JWT, CSRF                    │
   │                                         │ load session by sid                 │
   │                                         │────────────────────────────────────▶│
   │                                         │ update post WHERE owner_id = sub    │
   │                                         │────────────────────────────────────▶│
   │◀────────────────────────────────────────│ 200                                 │
   │                                         │                                     │
   │ 3. (15 min later) any admin request     │                                     │
   │────────────────────────────────────────▶│ JWT expired                         │
   │◀────────────────────────────────────────│ 401                                 │
   │ POST /api/v1/admin/auth/refresh         │                                     │
   │    Cookie: refresh                      │                                     │
   │────────────────────────────────────────▶│ hash, find session, rotate          │
   │                                         │────────────────────────────────────▶│
   │◀────────────────────────────────────────│ Set-Cookie: new access, new refresh │
   │ retry the original request              │                                     │
   │────────────────────────────────────────▶│                                     │
   │◀────────────────────────────────────────│ 200                                 │
   │                                         │                                     │
   │ 4. POST /api/v1/admin/auth/logout       │                                     │
   │────────────────────────────────────────▶│ delete admin_session                │
   │                                         │────────────────────────────────────▶│
   │◀────────────────────────────────────────│ clear cookies, 200                  │
```

## Public routes

- All public `GET` routes and `POST /api/v1/subscribers` need no token, and ignore one if it is sent.
- They never return the password hash, sessions or subscriber data.

## Client-side role check (UX only)

- On load, the admin app calls `GET /api/v1/admin/auth/me`. A `200` means the owner is logged in and shows the admin UI.
- A `401` tries a refresh once, then shows the password page.
- The public site never shows admin links or buttons, and the admin bundle is loaded only on the secret route.
- Hiding UI on the client is a convenience, not security. The server middleware is the real check.

## Hardening

- HTTPS only, plus `helmet` headers.
- CORS allows credentials only from the site's own origin.
- The admin route sends `X-Robots-Tag: noindex`.
- Tokens and passwords are never written to logs.
- Secrets (`JWT_SECRET`, `ADMIN_PATH`, `DATABASE_URL`, `CLOUDINARY_API_SECRET`) live only in environment variables.
- The secret path hides the admin area. The password, JWT and session are what actually protect it.
