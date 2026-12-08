# Newsletter sign-up API

## Goal
`POST /api/v1/subscribers`: a reader signs up for the newsletter from the Blog, Post or About page. It is the only public write. It upserts on email, always gives the same answer, never returns subscriber data, and is rate-limited per IP.

## Context
The tables and the `citext` unique email already exist (init migration). This adds the first public write, the first rate limiter (security.md lists four rate-limited routes, all with limits still TBD), and a reusable limiter middleware that the auth routes will use later. It builds on `validate`, `ValidationError`, `AppError` and the error handler from `public-posts-api`.

## Docs referenced
- docs/architecture.md: rate limiting belongs in `server/src/middleware`; route → middleware → controller → service.
- docs/database.md: `Subscriber` (`ownerId`, `email` citext unique, `source` enum, `subscribedAt`, `isActive`); unsubscribing sets `isActive = false` and rows are never deleted; the sign-up is an upsert, so a double submit never makes a duplicate; public routes never return subscriber data.
- docs/api.md: the route, "same `200` whether new or not", `429 RATE_LIMITED`. Its example says `"data": null`; the spec says `{ subscribed: true }` (see Open questions).
- docs/security.md: per-IP limits, `429 RATE_LIMITED` with `Retry-After`, `trust proxy` behind a proxy; the subscriber limit is TBD.
- docs/errors-and-validation.md: body validated with a shared Zod schema; `400` with `details`.
- docs/coding-standards.md: testing against the real `_test` DB.

## Database
None. `subscriber.email` is already `citext` with a unique index, so Prisma's `upsert` on `email` matches any capitalisation.

## Shared
| File | Create / Change | What |
| ---- | --------------- | ---- |
| shared/src/validators/subscribers.ts | Create | `subscribeBodySchema`: `email`: trimmed, valid email (`z.email`), max 255, messages for people ("Enter a valid email address"); `source`: `BLOG \| POST \| ABOUT` ("Source must be BLOG, POST or ABOUT"). `SubscribeInput` via `z.infer`. |
| shared/src/subscribers.ts | Create | `SubscribeResult { subscribed: true }`. |
| shared/src/index.ts | Change | Export both. |

## Server
| File | Create / Change | What |
| ---- | --------------- | ---- |
| server/package.json | Change | Add `express-rate-limit` ^8 (supports Express 5; in-memory store by default). |
| server/src/middleware/rate-limit.ts | Create | `createRateLimit({ windowMs, limit })`: wraps `rateLimit()` with `standardHeaders: 'draft-8'` (sends `RateLimit` headers and `Retry-After` on block), `legacyHeaders: false`, and a `handler` that calls `next(new AppError(429, 'RATE_LIMITED', 'Too many requests, try again later'))`, so the 429 comes from the central error handler in the usual `{ success: false, error }` shape. Exports `subscribeRateLimit` = 5 requests per 10 minutes per IP. Each limiter keeps its own `MemoryStore`, which tests can reset. |
| server/src/services/subscribers.ts | Create | `subscribe(input)`: looks up the site owner's id (`siteOwner.findFirst({ orderBy: { id: 'asc' }, select: { id: true } })`, the same rule as the profile service; no owner throws a plain `Error`, so the response is a 500 and the log shows why), then `subscriber.upsert({ where: { email }, create: { ownerId, email, source }, update: { isActive: true }, select: { id: true } })`. Returns nothing: the caller never learns whether the row was new. |
| server/src/controllers/subscribers.ts | Create | `createSubscriber`: calls the service, then `res.status(200).json({ success: true, data: { subscribed: true } })`. |
| server/src/routes/subscribers.ts | Create | `POST /`: `subscribeRateLimit`, then `validate({ body: subscribeBodySchema })`, then the controller. The limiter runs first, so invalid requests also count toward the limit. |
| server/src/routes/index.ts | Change | Mount `/subscribers`. |

### Tests
| File | Create / Change | What |
| ---- | --------------- | ---- |
| server/test/helpers/db.ts | Change | `seedOwner()` (the minimal owner `seedPosts` builds now; `seedPosts` reuses it). |
| server/test/subscribers.test.ts | Create | `beforeEach`: reset the DB, seed the owner, reset the limiter's store. **New email:** `200 { success: true, data: { subscribed: true } }`; one row, linked to the seeded owner, `isActive: true`, with the given `source`. **Same email, different case** (`Reader@Example.com` then `reader@example.COM`): identical response bodies, still one row. **Reactivate:** a row set to `isActive: false` becomes `true` after signing up again; still one row. **Ignored fields:** a body with `ownerId: 999` and `isActive: false` is stripped by Zod; the row uses the real owner and is active. **No data leak:** the response never contains `id`, `email`, `ownerId` or `isActive`. **400:** `not-an-email`, an email over 255 chars, a missing email, `source: 'HOME'` → `VALIDATION_ERROR` with `details[].path` naming the field; no row created. **429:** five requests pass, the sixth gets `429 RATE_LIMITED` with a `Retry-After` header, and no row is written for it. |

## Client
None. API only (the sign-up form comes later).

## Open questions
1. **Response body:** api.md's example says `"data": null`; the spec says `{ subscribed: true }`. I follow the spec and update api.md.
2. **On reactivation, only `isActive` changes.** The original `source` and `subscribedAt` are kept, as the spec says. The alternative is resetting `subscribedAt` to now, so the admin list shows when they came back.
3. **Email case stored as typed** on the first sign-up (`Reader@Example.com`). `citext` already makes matching case-insensitive, so no lower-casing.
4. **In-memory limiter store:** counts reset on restart and aren't shared between processes. That's fine for one server; a shared store (e.g. Redis) would be needed for several instances.
5. **`trust proxy` is not set.** Behind a host's proxy, every request would look like it comes from the proxy's IP and share one limit. It needs setting at deploy time (security.md already says so); I'll leave it for the deploy work and mention it again in the docs.
6. **New dependency:** `express-rate-limit` (MIT, widely used). Writing a limiter by hand is also possible, but the library handles IPv6 subnets and the standard headers.
7. **Docs to update:** api.md (sign-up example response, `RATE_LIMITED` and `SubscribeResult` implemented), security.md (subscriber limit: 5 per 10 minutes per IP; the limiter lives in `middleware/rate-limit.ts`; the in-memory store note).
8. **Workflow:** `create-feature` builds it, and this build also writes and runs the tests, as you asked.

## QA Scenarios
1. **Happy path:** `POST /api/v1/subscribers` `{ "email": "reader@example.com", "source": "POST" }` → `200 { success: true, data: { subscribed: true } }`; one active `subscriber` row owned by the site owner.
2. **Enumeration:** posting `READER@example.com` afterwards → the exact same `200` body; still one row.
3. **Reactivation:** a subscriber with `isActive: false` signs up again → `200`, `isActive` is `true`, still one row.
4. **Validation:** `{ "email": "nope", "source": "HOME" }` → `400 VALIDATION_ERROR` with `details` for `email` and `source`; no row.
5. **Rate limit:** the sixth request from one IP within 10 minutes → `429 RATE_LIMITED` with `Retry-After`; no row written.
6. **Role boundary:** a body with `ownerId` or `isActive: false` can't change the owner or deactivate anyone; no subscriber data is ever returned.

## Verification
- `npm run test -w server` (all suites).
- `npm run typecheck` and `npm run lint` from the root.
