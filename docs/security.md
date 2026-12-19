# Security

Security rules for the whole app. Details live in the topic docs: [auth.md](auth.md) for login, tokens and cookies, [errors-and-validation.md](errors-and-validation.md) for input validation and safe error responses, and [admin.md](admin.md) for what the admin area exposes.

## Secrets

- Secrets live in environment variables, never in code or the repo.
- `.env` and `.env.*` are gitignored. `.env.example` is checked in as a template with placeholder values and a comment for each variable.
- When a variable is added, add it to the matching `.env.example` in the same change.
- Client variables prefixed `VITE_` are bundled into the browser code and are public. Never put a secret in a `VITE_` variable.
- Secrets are never logged and never returned in an API response (see [admin.md](admin.md#what-the-admin-never-sees)).

### Server variables

| Variable                | Secret | Purpose                                                    | In `server/.env.example` |
| ----------------------- | ------ | ---------------------------------------------------------- | ------------------------ |
| `NODE_ENV`              | No     | `development`, `test` or `production` (default `development`) | Yes                   |
| `PORT`                  | No     | Port the API listens on                                    | Yes                      |
| `CLIENT_URL`            | No     | The allowed CORS origin                                    | Yes                      |
| `DATABASE_URL`          | Yes    | Postgres connection string for Prisma                      | Yes                      |
| `JWT_SECRET`            | Yes    | Signs access tokens; at least 32 random bytes              | Yes                      |
| `JWT_ISSUER`            | No     | `iss` claim put in and checked on every access token       | Yes                      |
| `JWT_AUDIENCE`          | No     | `aud` claim put in and checked on every access token       | Yes                      |
| `ADMIN_PATH`            | Yes    | The secret admin route: `/` + at least 12 of `A-Z a-z 0-9 _ -` | Yes                  |
| `CLOUDINARY_CLOUD_NAME` | No     | Cloudinary account                                         | Yes                      |
| `CLOUDINARY_API_KEY`    | No     | Cloudinary key, sent with signed uploads                   | Yes                      |
| `CLOUDINARY_API_SECRET` | Yes    | Signs uploads and calls the Admin API; server only         | Yes                      |
| `CLOUDINARY_ROOT_FOLDER` | No    | The only folder uploads go to and assets are accepted from (default `portfolio`) | Yes   |

The client's `ADMIN_PATH` (in `client/.env`, the same value as the server's) is read only by `client/vite.config.ts` at build time; only its SHA-256 is bundled, never the path. It is not a `VITE_` variable on purpose (see [admin.md](admin.md#where-it-lives)).

The server validates its environment with Zod at startup and refuses to start if a required variable is missing or malformed (for example, `JWT_SECRET` shorter than 32 bytes, or `JWT_SECRET` / `ADMIN_PATH` still set to the `.env.example` placeholder). The tests get fixed test-only auth values from `server/test/load-test-env.ts`. The schema is `server/src/config/env.ts`; add each new variable there as well as to `.env.example`.

The test suite reads `server/.env.test` instead (template `server/.env.test.example`, gitignored like `.env`). It only needs `DATABASE_URL`, pointing at a database whose name ends in `_test`; see [coding-standards.md](coding-standards.md#testing).

## JWT secret

- `JWT_SECRET` is at least 32 random bytes from a secure generator, for example `openssl rand -base64 48`. Never a word, phrase or reused value.
- Each environment (development, production) has its own secret.
- **On suspected compromise, rotate it:** generate a new secret, deploy it, and delete all `admin_session` rows. Every existing access token then fails verification and every refresh token finds no session, so the owner must log in again.

## Passwords

Hashed with Argon2id; the plain password is never stored or logged. Login is locked for 15 minutes after 5 failures. See [auth.md](auth.md#passwords).

## CORS

- CORS allows only the known client origin, `CLIENT_URL`. No wildcard, and no reflecting the request's `Origin` back.
- `credentials: true` is set, because auth uses cookies. Browsers only allow this with an exact origin.
- Requests from any other origin get no CORS headers.

## Security headers

`helmet` sets the security headers on every response: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, frame protection and others.

- The Content-Security-Policy must allow images from Cloudinary (`res.cloudinary.com`) and admin uploads to `api.cloudinary.com`. The exact policy is TBD.
- HTTPS only in production; HSTS tells browsers to never use plain HTTP.
- The admin path also sends `X-Robots-Tag: noindex`.

## Rate limiting

Rate limits stop brute force and abuse. They are applied per IP.

| Route                              | Why                                  | Limit |
| ---------------------------------- | ------------------------------------ | ----- |
| `POST /api/v1/admin/auth/login`    | Password guessing (the account also locks after 5 failures) | 10 per 15 minutes |
| `POST /api/v1/admin/auth/refresh`  | Token guessing                       | 30 per 15 minutes |
| `PUT /api/v1/admin/auth/password`  | Guessing the current password        | 5 per 15 minutes |
| `POST /api/v1/subscribers`         | Spam sign-ups                        | 5 per 10 minutes |

Over the limit, the API returns `429 RATE_LIMITED` with a `Retry-After` header. If the app runs behind a proxy, Express's `trust proxy` must be set so the limit uses the real client IP.

How it's built:

- Limiters are made with `createRateLimit({ windowMs, limit })` in `server/src/middleware/rate-limit.ts` (on `express-rate-limit`). Each route gets its own limiter and puts it first in its middleware chain, before `validate`, so invalid requests count too.
- Over the limit, the limiter passes `AppError(429, 'RATE_LIMITED', ...)` to the central error handler, so the body has the usual error shape. It also sends the standard `RateLimit` and `RateLimit-Policy` headers (draft 8).
- Counts are kept in memory: they reset when the server restarts and aren't shared between processes. Running several server instances would need a shared store (for example Redis).
- `trust proxy` is **not set yet**. Set it when deploying behind the host's proxy; until then every visitor behind that proxy would share one limit.

## Escaping user-generated content

Everything stored in the database is treated as untrusted when rendered, including content the owner wrote.

- React escapes text by default. Render post blocks, profile fields and other stored text as normal JSX text.
- Never use `dangerouslySetInnerHTML` with stored content. Rich text exists only for paragraph blocks, and it is **not HTML**: it is a JSON document (`post_block.rich`) that `client/src/components/post/rich-text.tsx` maps node by node to `<strong>`, `<em>`, `<code>` and `<a>`, with every piece of text as a JSX child. So no HTML sanitizer is needed.
- Rich text is checked twice. The API accepts only the allowed nodes and marks (`richParagraphSchema`, unknown keys are dropped) and only `http:`, `https:` and `mailto:` links. The public client re-parses it in `lib/normalize.ts` (anything malformed falls back to the plain `content`) and re-checks each `href` with `safeExternalUrl` before rendering. External links get `target="_blank" rel="noopener noreferrer nofollow"`.
- `PRE` (code) blocks are rendered as text inside `<pre><code>`, never as HTML.
- `MD` (Markdown) blocks are rendered by `react-markdown` (`client/src/components/post/markdown-block.tsx`), which builds React elements from the syntax tree, so text is still a JSX child. It must keep `skipHtml` and never add `rehype-raw` (raw HTML such as `<script>` is dropped), keep `urlTransform` limited to `safeExternalUrl` (http, https, mailto; anything else renders as plain text), and keep `img` disallowed (post images come only from the media library, so Markdown can't make the page load outside images). The `.md` import applies the same link rule and skips images and HTML.
- Links from stored content (social links, project links, résumé URL) must be `http:` or `https:`, checked in the Zod schema, so a `javascript:` URL can never be saved. External links open with `rel="noopener noreferrer"`.
- The client checks again before rendering: stored URLs reach an `href` only through `client/src/lib/links.ts` (`safeExternalUrl` allows `http:`, `https:` and `mailto:`; `socialLinkView` builds GitHub/LinkedIn URLs from handles with the handle URL-encoded). A stored project `color` is used as an inline background only if it's a hex value.
- The subscriber CSV export (`server/src/lib/csv.ts`, `toCsv`) prefixes a `'` to any cell that starts with `=`, `+`, `-`, `@`, a tab or a carriage return, so a crafted email can't run as a spreadsheet formula. It also quotes any cell containing `"`, `,`, CR or LF (doubling `"`), per RFC 4180, so a value can't spill into another column or row.

## Other protections

Covered in other docs, listed here for completeness:

- **Input validation:** every request is validated with Zod before a controller runs ([errors-and-validation.md](errors-and-validation.md)).
- **Safe errors:** no raw messages or stack traces reach the client ([errors-and-validation.md](errors-and-validation.md#what-is-sent-and-what-is-logged)).
- **Cookies and CSRF:** `HttpOnly`, `Secure`, `SameSite=Strict` cookies and a double-submit CSRF token ([auth.md](auth.md#cookies)).
- **Owner scoping:** every admin query filters by the session's owner id ([database.md](database.md#owner-scoping)).
- **SQL injection:** queries go through Prisma, which uses parameters. Raw SQL, if ever needed, uses `$queryRaw` with tagged templates, never string concatenation.
- **Uploads:** signed Cloudinary uploads; the server verifies each asset with the Cloudinary Admin API before saving it ([database.md](database.md#image-uploads-cloudinary)).

## Payments (not in scope)

The app has no payments, checkout or customer accounts today. If Stripe is ever added:

- Verify every webhook's signature with `stripe.webhooks.constructEvent` and the webhook signing secret before trusting any payload. The webhook route needs the raw request body, so it must not go through the JSON parser.
- Rate-limit checkout routes.
- Keep the Stripe secret key and webhook secret in environment variables.
