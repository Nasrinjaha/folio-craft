# Public posts and categories API

## Goal
Read-only public routes for the blog and journal: a filtered, paginated post list, one post with its blocks, "Keep reading" related posts, and categories with published-post counts for the filter pills. Every query only ever sees `status = PUBLISHED`.

## Context
Builds on the groundwork from `public-profile-api` (`createApp`, `AppError`, error handler, Prisma client, Vitest + test DB). This is the first route that takes input, so it also adds the `validate` middleware and the `400 VALIDATION_ERROR` path from errors-and-validation.md, and resolves api.md's pagination TBDs.

## Docs referenced
- docs/architecture.md: route → middleware → controller → service; schemas in `shared/src/validators`; types in `shared/src`.
- docs/database.md: Post / Category / PostBlock / Media; `publishedAt` is a `DATE`, never null when published; index `post (status, post_type, published_at DESC)` serves the list and related queries; public routes return only `PUBLISHED` posts.
- docs/api.md: the four routes, `{ success, data, meta }`, `404 POST_NOT_FOUND` for drafts too, list example fields.
- docs/errors-and-validation.md: Zod at the route boundary via `validate({ params, query })`, controllers see parsed input only, `400` with `details: { path, message }[]`.
- docs/coding-standards.md: testing rules (real `_test` DB, seed out of order, deep key scan); `async-parallel` (run `findMany` and `count` together).
- docs/security.md: public routes, no admin-only fields.

## Database
None. Existing indexes cover these queries.

## Shared
| File | Create / Change | What |
| ---- | --------------- | ---- |
| shared/src/validators/posts.ts | Create | `listPostsQuerySchema`: `type` (`BLOG \| JOURNAL`, optional), `category` (trimmed string 1–60, optional), `featured` (`z.stringbool({ truthy: ['true'], falsy: ['false'] })`, optional), `page` (`z.coerce.number().int().min(1)`, default 1), `limit` (int 1–50, default 12). `postSlugParamsSchema`: `slug` `^[a-z0-9-]+$`, max 200. Messages written for people. Types via `z.infer`. |
| shared/src/validators/categories.ts | Create | `listCategoriesQuerySchema`: `section` (`BLOG \| JOURNAL`, optional). |
| shared/src/posts.ts | Create | `PostCard { id, slug, title, excerpt, postType, publishedAt, readTimeMin, isFeatured, location, category: { id, name }, cover: MediaImage \| null }`, `PostBlockItem { id, blockType, content, media: MediaImage \| null }`, `PostDetail = PostCard & { blocks: PostBlockItem[] }`, `CategoryWithCount { id, name, section, postCount }`. |
| shared/src/index.ts | Change | Export the new types; switch to value exports (`export *`) for the validators, since they're runtime schemas. |

`publishedAt` is sent as `"YYYY-MM-DD"` (see Open questions).

## Server
| File | Create / Change | What |
| ---- | --------------- | ---- |
| server/src/middleware/validate.ts | Create | `validate({ params?, query?, body? })`: `safeParse` each part. Success: put parsed values back (`req.body =`; `params`/`query` via `Object.defineProperty`, because Express 5's `req.query` is a read-only getter). Failure: `next(new ValidationError(issues))`. |
| server/src/lib/app-error.ts | Change | Add `ValidationError extends AppError` (400, `VALIDATION_ERROR`, "Invalid request") carrying `details: ValidationIssue[]` built from Zod issues (`path`, `message` only). |
| server/src/middleware/error-handler.ts | Change | Include `details` when the error is a `ValidationError`. |
| server/src/services/media-select.ts | Create | `mediaImageSelect` + `toMediaImage()`, moved out of `services/profile.ts` so posts reuse them. |
| server/src/services/profile.ts | Change | Import the two from `media-select.ts`. No behaviour change. |
| server/src/services/post-selects.ts | Create | The shared selects: `postCardSelect` (card fields + `category { id, name }` + `cover`), `postDetailSelect` (card + `blocks { id, blockType, content, media }` ordered by `position`), and `toPostCard()` / `toPostDetail()` mappers (`publishedAt` → `YYYY-MM-DD`). Every route builds its response from these. |
| server/src/services/posts.ts | Create | `listPublishedPosts(query)`: `where = { status: 'PUBLISHED', postType?, isFeatured?, category: { name: { equals, mode: 'insensitive' } }? }`; `findMany` + `count` with `Promise.all`; `orderBy [{ publishedAt: 'desc' }, { id: 'desc' }]` (dates tie, so `id` breaks ties); `skip/take`; returns `{ posts, meta }`. `getPublishedPost(slug)`: `findFirst({ where: { slug, status: 'PUBLISHED' } })`, none → `AppError(404, 'POST_NOT_FOUND', 'Post not found')`. `getRelatedPosts(slug)`: same 404 lookup, then up to 3 published posts with the same `postType`, `id` ≠ current, same ordering. |
| server/src/services/categories.ts | Create | `listCategories(section?)`: `findMany` with `_count: { select: { posts: { where: { status: 'PUBLISHED' } } } }`, ordered by `section`, then `name`; maps to `CategoryWithCount`. Categories with 0 published posts are included. |
| server/src/controllers/posts.ts | Create | `listPosts`, `getPost`, `getRelated`: read parsed `req.query` / `req.params`, call one service, send `{ success, data, meta? }`. |
| server/src/controllers/categories.ts | Create | `listCategories` controller. |
| server/src/routes/posts.ts | Create | `GET /` (`validate({ query })`), `GET /:slug` and `GET /:slug/related` (`validate({ params })`). |
| server/src/routes/categories.ts | Create | `GET /` (`validate({ query })`). |
| server/src/routes/index.ts | Change | Mount `/posts` and `/categories`. |

### Tests
| File | Create / Change | What |
| ---- | --------------- | ---- |
| server/test/helpers/db.ts | Change | `seedPosts()`: a minimal owner; categories Engineering, Design (BLOG), Travel (JOURNAL), plus an empty one; published blog posts with different dates (one featured, two on the same date to check the tie-break), a draft blog post in Engineering (featured, newest date, so it would come first if drafts leaked), published and draft journal posts; one post whose blocks are inserted out of `position` order, including an `IMAGE` block with media. Returns slugs for the tests. |
| server/test/posts.test.ts | Create | **List:** only published, `publishedAt` desc then `id` desc, `meta { page: 1, limit: 12, total }`, no `blocks` key, exact card keys. **Filters:** `type=JOURNAL`, `category=engineering` (case-insensitive), `featured=true`, `featured=false`, combined, unknown category → `[]`, total 0. **Pagination:** `limit=2&page=2` → the right slice; page past the end → `[]` with the real total. **Detail:** blocks in `position` order, `IMAGE` block has `media`, others `media: null`, category and cover. **Related:** same type only, excludes itself and drafts, at most 3, newest first. **404s:** missing slug and draft slug give identical `POST_NOT_FOUND` bodies on `/:slug` and `/:slug/related`. **400s:** `limit=51`, `limit=0`, `page=0`, `page=abc`, `type=NEWS`, `featured=maybe`, slug `Bad_Slug` → `VALIDATION_ERROR` with `details[].path` naming the field. **No leaks:** no `status`, `ownerId`, `position`, `cloudinaryPublicId` keys anywhere. |
| server/test/categories.test.ts | Create | Counts include published posts only (the draft in Engineering isn't counted); `section=JOURNAL` filters; the empty category returns `postCount: 0`; `section=NEWS` → 400 with `details`. |

## Client
None. API only.

## Open questions
1. **Branch base:** this branch was created from `public-profile-api` with that work still uncommitted. The plan depends on it (`createApp`, error handler, test setup). Commit the profile work first, or this branch will carry both features.
2. **`category` filter by name:** the spec says name, and Category has no slug column. I match it case-insensitively (`category=engineering` finds "Engineering"; "Daily life" is sent as `category=Daily%20life`). An unknown name returns an empty list, not 404. A slug column would be a later schema change.
3. **`publishedAt` format:** it's a `DATE` column, so I return `"2026-11-20"` instead of api.md's `"2026-11-20T09:00:00.000Z"`. A full timestamp at midnight UTC shows the previous day for readers west of UTC. api.md's example gets updated.
4. **Empty categories:** returned with `postCount: 0`; the client decides whether to hide them.
5. **Docs to update:** api.md (pagination defaults page 1, limit 12, max 50; the `category` and `featured` semantics; date format; example responses for detail, related and categories; `VALIDATION_ERROR` now implemented), errors-and-validation.md (Express 5 `req.query` note in the `validate` section).
6. **Workflow:** as before, `create-feature` builds the code, and this build also writes and runs the tests you asked for.

## QA Scenarios
1. **Happy path:** `GET /api/v1/posts?type=BLOG&category=engineering&page=1&limit=12` → `200`, published Engineering blog posts newest first, each with `category.name` and `cover`, no `blocks`, `meta { page: 1, limit: 12, total }`.
2. **Role boundary (drafts):** a `DRAFT` post never appears in the list, never counts in `/api/v1/categories`, and `GET /api/v1/posts/<draft-slug>` and `/related` return the same `404 POST_NOT_FOUND` as a missing slug.
3. **Detail:** `GET /api/v1/posts/<slug>` → blocks ordered by `position`; the `IMAGE` block has `media { secureUrl, width, height, altText }`.
4. **Related:** `GET /api/v1/posts/<slug>/related` → at most 3 published posts of the same `postType`, newest first, never the post itself.
5. **Validation:** `GET /api/v1/posts?limit=51&featured=maybe` → `400 VALIDATION_ERROR` with `details` for `limit` and `featured`.
6. **Edge cases:** `page=99` → `200`, `data: []`, `meta.total` still correct; `category=nope` → `data: []`, `total: 0`; `GET /api/v1/categories?section=JOURNAL` lists Travel with only its published count.

## Verification
- `npm run test -w server` (all suites, including the profile tests).
- `npm run typecheck` and `npm run lint` from the root.
