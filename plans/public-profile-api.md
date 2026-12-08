# Public profile API: `GET /api/v1/profile`

## Goal
A public, read-only endpoint that returns the site owner's profile and its ordered lists (socials, facts, story, skills, projects, experience, services), so the Home and About pages can render from the database. It never exposes login or session data.

## Context
The server is still a stub (`server/src/index.ts` exports `{}`), so this first route also lays the groundwork every later route reuses: the Express app, env validation, the Prisma client, `AppError`, the not-found and error handlers, shared response types, and a test setup against a real test database.

## Docs referenced
- docs/architecture.md: route → controller → service → Prisma layering; kebab-case files; response types live in `shared/src`.
- docs/database.md: SiteOwner and profile-list models, one owner row, single cached `PrismaClient` with `@prisma/adapter-pg`, public routes return only public fields.
- docs/api.md: `{ success, data }` / `{ success, error }` shape, `GET /api/v1/profile` is the one singular resource, Prisma `P2002`/`P2025` mapping.
- docs/errors-and-validation.md: `AppError(status, code, message)`, one error handler after all routes, catch-all `404 NOT_FOUND`, never send stacks; Express 5 forwards async errors.
- docs/security.md: helmet, CORS limited to `CLIENT_URL` with credentials, env validated with Zod at startup.
- docs/coding-standards.md: strict TS, function declarations with return types, async/await, import order, throw `AppError`.

## Database
None. Uses the existing schema. No migration.

## Shared
| File | Create / Change | What |
| ---- | --------------- | ---- |
| shared/src/api.ts | Create | `ApiSuccess<T>`, `ApiFailure`, `ValidationIssue` (as in errors-and-validation.md). |
| shared/src/profile.ts | Create | `PublicProfile` and its parts: `MediaImage { secureUrl, width, height, altText }`, `SocialLinkItem`, `ProfileFactItem`, `StoryParagraphItem`, `SkillItem`, `ProjectItem` (with `image: MediaImage \| null`), `ExperienceItem`, `ServiceItem`. |
| shared/src/index.ts | Change | Re-export both. |

Response `data` (items carry `id` for React keys; no `ownerId`, `sortOrder`/`position`, timestamps, or Cloudinary internals like `cloudinaryPublicId`, `format`, `bytes`):

```ts
{
  name, initials, role, tagline, intro, quote, email, latestTrip, resumeUrl,
  photo: MediaImage | null,
  socialLinks: { id, platform, handleOrUrl }[],
  facts: { id, icon, label, value }[],
  storyParagraphs: { id, content }[],
  skills: { id, name, icon, tone }[],
  projects: { id, name, projectType, color, url, image: MediaImage | null }[],
  experiences: { id, role, organization, startYear, endYear, description, isCurrent }[],
  services: { id, label, icon, tone }[],
}
```

## Server
| File | Create / Change | What |
| ---- | --------------- | ---- |
| server/src/config/env.ts | Create | Zod schema for `NODE_ENV`, `PORT`, `CLIENT_URL`, `DATABASE_URL`; parse `process.env` once, exit with a clear message if invalid. |
| server/src/lib/prisma.ts | Create | One `PrismaClient` with `PrismaPg({ connectionString })`, cached on `globalThis` outside production. |
| server/src/lib/app-error.ts | Create | `class AppError extends Error { status; code }`. |
| server/src/middleware/not-found.ts | Create | Catch-all → `404 NOT_FOUND`. |
| server/src/middleware/error-handler.ts | Create | `AppError` → its status/code/message; Prisma `P2002` → `409 CONFLICT`; `P2025` → `404 RECORD_NOT_FOUND`; malformed JSON → `400 VALIDATION_ERROR`; else `500 INTERNAL_ERROR` "Something went wrong". Logs 4xx without stack, 5xx in full (`console` until the logger is decided). |
| server/src/services/profile.ts | Create | `getPublicProfile(): Promise<PublicProfile>`. `prisma.siteOwner.findFirst({ orderBy: { id: 'asc' }, select: publicProfileSelect })`. `publicProfileSelect` is an explicit allow-list (`satisfies Prisma.SiteOwnerSelect`) that never names `passwordHash`, `failedLoginCount`, `lockedUntil` or `sessions`. Lists ordered by `sortOrder` then `id`; story by `position`; experiences by `isCurrent desc, startYear desc, id asc`. Maps the result to `PublicProfile` (e.g. `profileFacts` → `facts`), so a new schema column can't appear in the response without a code change. No row → `throw new AppError(404, 'PROFILE_NOT_FOUND', 'Profile not found')`. |
| server/src/controllers/profile.ts | Create | `getProfile(req, res)`: calls the service, sends `{ success: true, data }` typed as `ApiSuccess<PublicProfile>`. |
| server/src/routes/profile.ts | Create | `router.get('/', getProfile)`. No `validate` (the route takes no input). |
| server/src/routes/index.ts | Create | API router: mounts `profile` at `/profile`. |
| server/src/app.ts | Create | `createApp()`: helmet, CORS (`origin: CLIENT_URL`, `credentials: true`), `express.json()`, `/api/v1` router, not-found, error handler. No `listen`, so tests can import it. |
| server/src/index.ts | Change | Load env, `createApp().listen(env.PORT)`. |

### Tests
| File | Create / Change | What |
| ---- | --------------- | ---- |
| server/package.json | Change | Dev deps `vitest`, `supertest`, `@types/supertest`; script `"test": "vitest run"`. |
| server/vitest.config.ts | Create | Node environment, `globalSetup`, `fileParallelism: false` (one shared test DB). |
| server/.env.test.example | Create | `DATABASE_URL` for `my_portfolio_test` (`.env.test` itself is already gitignored by `.env.*`). |
| server/test/global-setup.ts | Create | Load `.env.test`; **refuse to run unless the database name ends in `_test`** (so the dev DB is never emptied); run `prisma migrate deploy`. |
| server/test/helpers/db.ts | Create | `resetDb()`: `TRUNCATE` all app tables `RESTART IDENTITY CASCADE`. `seedProfile()`: owner + photo + every list, inserted with shuffled `sortOrder`/`position` and a past job with a later `startYear` than the current one, so ordering is really tested. |
| server/test/profile.test.ts | Create | Supertest against `createApp()`: (1) `200`, `success: true`, exact key set on `data` and on each list item; (2) every list in the expected order, current experience first, then `startYear` desc; (3) no `passwordHash`, `failedLoginCount`, `lockedUntil`, `sessions`, `ownerId`, `cloudinaryPublicId` anywhere in the JSON (deep key scan); (4) empty DB → `404` with `code: 'PROFILE_NOT_FOUND'`; (5) owner with no photo, project without image, empty lists → `photo: null`, `image: null`, `[]`. |

## Client
None. API only; the Home and About pages will use it in a later feature.

## Open questions
1. **New server folders not in architecture.md:** `src/config`, `src/lib` and `test/`. I'll add them to architecture.md, plus a short Testing section in coding-standards.md (Vitest + Supertest, real test DB, `npm run test -w server`).
2. **api.md:** add `PROFILE_NOT_FOUND` (404) to the error-code table and a response example for `GET /api/v1/profile`.
3. **Test DB setup:** add the `my_portfolio_test` step to database-setup.md (in Bangla, like the rest of that doc). You create the empty DB once in pgAdmin, owner `portfolio_app`, and copy `.env.test.example` → `.env.test`.
4. **Workflow:** `create-feature` doesn't write tests. Since you asked for them, the build writes the code and then these tests, and runs them.
5. **Caching:** no `Cache-Control` for this public route yet (not in the docs). Left out.

## QA Scenarios
1. **Happy path:** seeded owner, `GET /api/v1/profile` → `200`, `{ success: true, data }` with the profile fields, `photo { secureUrl, width, height, altText }` and all 7 lists.
2. **Ordering:** skills seeded with `sortOrder` 2, 0, 1 → returned 0, 1, 2; story paragraphs by `position`; experiences: the `isCurrent` job first even though a past job has a later `startYear`, then the rest by `startYear` desc.
3. **Role boundary (no leaks):** the response contains none of `passwordHash`, `failedLoginCount`, `lockedUntil`, `sessions`, `ownerId`, `createdAt`, `cloudinaryPublicId` at any depth; no auth cookie or header is needed and any sent is ignored.
4. **Edge case, no owner:** empty `site_owner` table → `404 { success: false, error: { code: 'PROFILE_NOT_FOUND', message: 'Profile not found' } }`.
5. **Edge case, sparse owner:** no photo, project without image, no services → `photo: null`, `image: null`, `services: []`, still `200`.
6. **Unknown route:** `GET /api/v1/profil` → `404 NOT_FOUND` in the standard error shape.

## Verification
- `npm run test -w server` (needs `my_portfolio_test` and `server/.env.test`).
- `npm run typecheck` and `npm run lint` from the root.
- Manual: `npm run dev -w server`, then `curl http://localhost:4000/api/v1/profile` returns `404 PROFILE_NOT_FOUND` on the empty dev DB.
