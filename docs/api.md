# API

The Express API is REST and versioned under `/api/v1`. It owns all business logic; the client only talks to it over HTTP. See [architecture.md](architecture.md) for the server layers, [auth.md](auth.md) for login and tokens, and [database.md](database.md) for the data behind each resource.

## Conventions

- Resources are plural nouns: `/api/v1/posts`, `/api/v1/categories`, `/api/v1/subscribers`.
- `/profile` is the one singular resource, because the site has a single owner.
- Admin resources sit under `/api/v1/admin`. In the tables below, `/admin/...` is short for `/api/v1/admin/...`.

| Verb     | Action                                                            |
| -------- | ----------------------------------------------------------------- |
| `GET`    | Read                                                              |
| `POST`   | Create                                                            |
| `PATCH`  | Update part of a record                                           |
| `PUT`    | Replace a whole set, such as a post's blocks or a list's order    |
| `DELETE` | Remove                                                            |

## Response shape

Every JSON response follows one shape.

**Success**

```json
{ "success": true, "data": { "id": 12, "title": "..." } }
```

List endpoints add `meta`:

```json
{
  "success": true,
  "data": [ ... ],
  "meta": { "page": 1, "limit": 12, "total": 37 }
}
```

**Failure**

```json
{
  "success": false,
  "error": {
    "code": "POST_NOT_FOUND",
    "message": "Post not found"
  }
}
```

`details` is present only for validation errors, and holds the Zod issues:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request body",
    "details": [
      { "path": ["title"], "message": "Required" }
    ]
  }
}
```

- Deletes return `200` with `"data": null`, so they follow the shape too.
- The only non-JSON response is the subscriber CSV export.

## Pagination

List endpoints take `page` and `limit` query parameters and return `meta: { page, limit, total }`.

| Setting        | Value |
| -------------- | ----- |
| Default `page` | 1     |
| Default `limit`| 12    |
| Maximum `limit`| 50    |

Both must be whole numbers of at least 1; anything else (including `limit` over 50) is `400 VALIDATION_ERROR`. A page past the end returns `data: []` with the real `total`. Schema: `listPostsQuerySchema` in `shared/src/validators/posts.ts`.

## Status codes

| Status | Meaning                                                                                                    |
| ------ | ---------------------------------------------------------------------------------------------------------- |
| `200`  | OK                                                                                                         |
| `201`  | Created, with the new record in `data`                                                                     |
| `400`  | Validation failed                                                                                          |
| `401`  | Not logged in, or the token is expired or invalid                                                          |
| `403`  | Logged in but not allowed                                                                                  |
| `404`  | Not found. Also returned for a draft requested on a public route, and for a record outside the owner's scope. |
| `409`  | Conflict: the slug is taken, a category still has posts, or an image is still used in a post               |
| `423`  | Account locked after too many failed logins                                                                |
| `429`  | Rate limited                                                                                               |
| `500`  | Unexpected error. The message is generic; the details go to the log only.                                  |

## Error codes

| Code                    | Status | When                                                         |
| ----------------------- | ------ | ------------------------------------------------------------ |
| `VALIDATION_ERROR`      | 400    | Request body, params or query fail Zod validation.           |
| `UNAUTHORIZED`          | 401    | No access token, or it is expired or invalid; session revoked. |
| `INVALID_PASSWORD`      | 401    | Login with a wrong password.                                 |
| `INVALID_REFRESH_TOKEN` | 401    | Refresh token missing, expired, unknown or reused.           |
| `FORBIDDEN`             | 403    | Role is not `ADMIN`.                                         |
| `CSRF_INVALID`          | 403    | CSRF header missing or doesn't match the cookie.             |
| `NOT_FOUND`             | 404    | Unknown route.                                               |
| `POST_NOT_FOUND`        | 404    | No post with that slug or id, or it is a draft on a public route. |
| `CATEGORY_NOT_FOUND`    | 404    | No category with that id.                                    |
| `MEDIA_NOT_FOUND`       | 404    | No media row with that id, or the asset isn't on Cloudinary. |
| `SUBSCRIBER_NOT_FOUND`  | 404    | No subscriber with that id.                                  |
| `PROFILE_NOT_FOUND`     | 404    | `GET /api/v1/profile` when no owner row exists yet.          |
| `RECORD_NOT_FOUND`      | 404    | A profile-list item doesn't exist; also Prisma `P2025`.      |
| `SLUG_TAKEN`            | 409    | Another post already uses that slug.                         |
| `CATEGORY_IN_USE`       | 409    | Deleting a category that still has posts (drafts included).  |
| `CATEGORY_EXISTS`       | 409    | A category with that name (ignoring case) already exists in that section. Has `details` on `name`. |
| `MEDIA_IN_USE`          | 409    | Deleting an image still used in a post block. The message names the posts. |
| `MEDIA_EXISTS`          | 409    | `POST /admin/media` with a `publicId` already in the library. |
| `CONFLICT`              | 409    | Any other unique-constraint clash (Prisma `P2002`).          |
| `ACCOUNT_LOCKED`        | 423    | `locked_until` is in the future.                             |
| `RATE_LIMITED`          | 429    | Too many requests from this IP.                              |
| `INTERNAL_ERROR`        | 500    | Anything unexpected.                                         |

Codes already implemented: `NOT_FOUND`, `PROFILE_NOT_FOUND`, `POST_NOT_FOUND`, `SLUG_TAKEN` (with `details` on `slug`), `RATE_LIMITED`, `CONFLICT`, `RECORD_NOT_FOUND`, `SUBSCRIBER_NOT_FOUND`, `VALIDATION_ERROR` (with `details`, and for malformed JSON) and `INTERNAL_ERROR`. The other specific codes beyond those in the spec are proposals; adjust them as the code is written, and keep this table in sync.

## Structure

Each request flows:

```
route → middleware (validate, requireAdmin) → controller → service → Prisma
```

- **Controllers** stay thin: read the validated input, call one service function, send the response.
- **Services** hold all logic: transactions, Cloudinary calls, slug checks and ownership filters.
- **Validators:** Zod schemas live in `shared/src/validators`. The server's `validate` middleware and the admin forms import the same schemas, and request and response types are inferred from them with `z.infer`.
- **Errors:** a central error handler turns thrown `AppError(status, code, message)` objects and Prisma errors into the error shape:
  - `P2002` (unique constraint) → `409`
  - `P2025` (record not found) → `404`
  - anything else → `500 INTERNAL_ERROR`, details logged only.

Folders, under `server/`: `src/routes`, `src/controllers`, `src/services`, `src/middleware`. Validators are in `shared/src/validators`.

## Public routes

No auth. They only ever return `PUBLISHED` posts and public fields.

| Method | Path                                                              | Returns                                                                                   |
| ------ | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/profile`                                                 | The owner's profile with socials, facts, story, skills, projects, experience and services. |
| `GET`  | `/api/v1/posts?type=BLOG\|JOURNAL&category=&featured=&page=&limit=` | Paginated list of published posts.                                                      |
| `GET`  | `/api/v1/posts/:slug`                                             | One post with its category and ordered blocks.                                           |
| `GET`  | `/api/v1/posts/:slug/related`                                     | "Keep reading": 3 posts of the same type.                                                |
| `GET`  | `/api/v1/categories?section=BLOG\|JOURNAL`                        | Categories with post counts, for the filter pills.                                       |
| `POST` | `/api/v1/subscribers`                                             | Newsletter sign-up (upsert on email). Rate-limited.                                       |

`POST /api/v1/subscribers` returns the same `200` whether the email is new or already subscribed, so the route can't be used to check who is on the list.

Unsubscribe link: TBD. It needs a signed token.

### Example: profile

```http
GET /api/v1/profile
```

```json
{
  "success": true,
  "data": {
    "name": "Your Name",
    "initials": "YN",
    "role": "Full-stack developer",
    "tagline": "Building calm software",
    "intro": "I build web apps…",
    "quote": "Simple is hard.",
    "email": "me@example.com",
    "latestTrip": "Kyoto, Japan",
    "resumeUrl": "https://example.com/resume.pdf",
    "photo": { "secureUrl": "https://res.cloudinary.com/...", "width": 800, "height": 1000, "altText": "Portrait" },
    "socialLinks": [{ "id": 2, "platform": "github", "handleOrUrl": "https://github.com/..." }],
    "facts": [{ "id": 1, "icon": "map-pin", "label": "Based in", "value": "Dhaka" }],
    "storyParagraphs": [{ "id": 1, "content": "…" }],
    "skills": [{ "id": 4, "name": "React", "icon": "atom", "tone": "BLUE" }],
    "projects": [{ "id": 1, "name": "Shop", "projectType": "E-commerce", "color": "#3E5BA9", "url": "https://...", "image": null }],
    "experiences": [{ "id": 2, "role": "Senior developer", "organization": "Now Co", "startYear": 2021, "endYear": null, "description": "…", "isCurrent": true }],
    "services": [{ "id": 3, "label": "Web apps", "icon": "layout", "tone": "BLUE" }]
  }
}
```

- The type is `PublicProfile` from `@my-portfolio/shared`. `photo` and a project's `image` are `null` when not set.
- Lists are ordered by `sortOrder` (story paragraphs by `position`). Experiences: current role first, then `startYear` descending.
- Built from an explicit Prisma `select`, so `passwordHash`, `failedLoginCount`, `lockedUntil`, sessions, owner ids, ordering columns, timestamps and Cloudinary internals never appear.
- No owner row yet: `404 PROFILE_NOT_FOUND`.

### Example: list posts

```http
GET /api/v1/posts?type=BLOG&category=engineering&page=1&limit=12
```

```json
{
  "success": true,
  "data": [
    {
      "id": 12,
      "slug": "shipping-a-portfolio",
      "title": "Shipping a portfolio",
      "excerpt": "What I learned building this site.",
      "postType": "BLOG",
      "publishedAt": "2026-11-20",
      "readTimeMin": 6,
      "isFeatured": true,
      "location": null,
      "category": { "id": 3, "name": "Engineering" },
      "cover": { "secureUrl": "https://res.cloudinary.com/...", "width": 2100, "height": 900, "altText": "Desk with a laptop" }
    }
  ],
  "meta": { "page": 1, "limit": 12, "total": 37 }
}
```

Query parameters (all optional):

| Param      | Values | Notes |
| ---------- | ------ | ----- |
| `type`     | `BLOG`, `JOURNAL` | |
| `category` | A category **name**, matched case-insensitively (`engineering` finds "Engineering"; `Daily%20life` finds "Daily life") | Categories have no slug. An unknown name returns `data: []`, not 404. |
| `featured` | `true`, `false` | Only these two strings; `featured=yes` is a 400. |
| `page`, `limit` | See [Pagination](#pagination) | |

- Ordered by `publishedAt` descending, then `id` descending (dates are calendar days and often tie).
- `publishedAt` is a calendar date, `"YYYY-MM-DD"`: the column is a `DATE`, and a midnight-UTC timestamp would show the previous day west of UTC.
- List items are `PostCard`s (`@my-portfolio/shared`): no `blocks`. Every post route builds its fields from the same "post card" select (`server/src/services/post-selects.ts`).

### Example: one post

```http
GET /api/v1/posts/shipping-a-portfolio
```

The card fields above, plus `blocks` in `position` order (`PostDetail`). Only `IMAGE` blocks have `media`; their `content` is the optional caption.

```json
{
  "success": true,
  "data": {
    "id": 12,
    "slug": "shipping-a-portfolio",
    "...": "card fields",
    "blocks": [
      { "id": 301, "blockType": "P", "content": "Intro paragraph.", "media": null },
      { "id": 302, "blockType": "IMAGE", "content": "My desk", "media": { "secureUrl": "https://res.cloudinary.com/...", "width": 1200, "height": 800, "altText": "A desk" } }
    ]
  }
}
```

A missing slug and a draft both return the same `404 POST_NOT_FOUND`. A slug that isn't lowercase letters, numbers and dashes is a `400 VALIDATION_ERROR`.

### Example: related posts

`GET /api/v1/posts/shipping-a-portfolio/related` returns up to 3 `PostCard`s: other published posts of the same `postType`, newest first, never the post itself. `404 POST_NOT_FOUND` if the slug is missing or a draft.

### Example: categories

```http
GET /api/v1/categories?section=BLOG
```

```json
{
  "success": true,
  "data": [
    { "id": 2, "name": "Design", "section": "BLOG", "postCount": 4 },
    { "id": 1, "name": "Engineering", "section": "BLOG", "postCount": 12 }
  ]
}
```

- `postCount` counts published posts only.
- Ordered by `section`, then `name`. Categories with no published posts are included (`postCount: 0`); the client decides whether to show them.
- `section` is optional (`BLOG` or `JOURNAL`); anything else is a 400.

### Example: sign up

```http
POST /api/v1/subscribers
Content-Type: application/json

{ "email": "reader@example.com", "source": "POST" }
```

```json
{ "success": true, "data": { "subscribed": true } }
```

- Body: `email` (trimmed, valid, at most 255 characters) and `source` (`BLOG`, `POST` or `ABOUT`: the page the form was on). Schema: `subscribeBodySchema` in `shared/src/validators/subscribers.ts`. Other fields, such as `ownerId` or `isActive`, are dropped.
- Upsert on `email`: a new email creates an active subscriber owned by the site owner; an existing one (any capitalisation, since the column is `citext`) is set back to `isActive: true`, keeping its original `source` and `subscribedAt`.
- The response is always the one above (`SubscribeResult`), new or not. No subscriber data is ever returned.
- Rate limit: 5 requests per 10 minutes per IP, invalid ones included; the sixth gets `429 RATE_LIMITED` with a `Retry-After` header (see [security.md](security.md#rate-limiting)).

## Auth routes

See [auth.md](auth.md) for the full flow, cookies and CSRF.

| Method | Path                            | Purpose                                                   |
| ------ | ------------------------------- | --------------------------------------------------------- |
| `POST` | `/api/v1/admin/auth/login`      | Check the password, create a session, set cookies.        |
| `POST` | `/api/v1/admin/auth/refresh`    | Rotate the refresh token and issue a new access token.    |
| `POST` | `/api/v1/admin/auth/logout`     | Delete the session and clear cookies.                     |
| `GET`  | `/api/v1/admin/auth/me`         | `200` if logged in; used by the admin app on load.        |
| `PUT`  | `/api/v1/admin/auth/password`   | Change the password (needs the current one); deletes other sessions. |

### Example: login

```http
POST /api/v1/admin/auth/login
Content-Type: application/json

{ "password": "correct horse battery staple" }
```

Success: `200`, with `Set-Cookie` headers for the access, refresh and CSRF cookies.

```json
{ "success": true, "data": { "owner": { "id": 1, "name": "..." } } }
```

Locked account: `423`.

```json
{ "success": false, "error": { "code": "ACCOUNT_LOCKED", "message": "Too many failed attempts. Try again later." } }
```

### Example: refresh, me, logout, password

```http
POST /api/v1/admin/auth/refresh
Cookie: admin_refresh=…; admin_csrf=…
X-CSRF-Token: <the admin_csrf cookie's value>
```

`200` with new access, refresh and CSRF cookies and `{ "owner": { "id": 1, "name": "..." } }`. Missing, expired, unknown or reused token: `401 INVALID_REFRESH_TOKEN`, and the auth cookies are cleared. Reuse also deletes the session.

- `GET /api/v1/admin/auth/me` → `200 { "owner": { "id", "name" } }`, or `401 UNAUTHORIZED`.
- `POST /api/v1/admin/auth/logout` (with `X-CSRF-Token`) → `200 { "loggedOut": true }`, cookies cleared.
- `PUT /api/v1/admin/auth/password` (with `X-CSRF-Token`), body `{ "currentPassword", "newPassword" }` (`changePasswordBodySchema`): `newPassword` is 12–128 characters and differs from the current one, else `400`. A wrong current password → `401 INVALID_PASSWORD` (counts toward the lockout). Success → `200 { "passwordChanged": true }`; every other session is deleted, the current one stays.

Every `/api/v1/admin` response carries `X-Robots-Tag: noindex, nofollow`. A state-changing request without a matching `X-CSRF-Token` gets `403 CSRF_INVALID`.

## Admin routes

Every route needs a valid access token and the `ADMIN` role, checked by the `requireAdmin` middleware. State-changing requests also send the CSRF header. Every query is scoped to the logged-in owner.

### Posts

Built in `routes/admin/posts.ts` → `controllers/admin-posts.ts` → `services/admin-posts.ts`; schemas in `shared/src/validators/admin-posts.ts`, response types in `shared/src/admin-posts.ts`. Every route runs `requireAdmin`; `POST`, `PATCH`, `PUT` and `DELETE` also run `requireCsrf`. Every query filters by the session's `ownerId`, so another owner's post is a `404 POST_NOT_FOUND`.

| Method   | Path                       | Notes                                                             |
| -------- | -------------------------- | ----------------------------------------------------------------- |
| `GET`    | `/admin/posts`             | Includes drafts. Query: `status` (`DRAFT`/`PUBLISHED`), `type` (`BLOG`/`JOURNAL`), `categoryId`, `q` (title contains, any case, ≤ 100 chars), `page`, `limit` (1–50, default 20). Newest edit first (`updatedAt desc, id desc`). Returns `AdminPostListItem[]` + `meta`. |
| `POST`   | `/admin/posts`             | Create a **DRAFT** together with its blocks (at least one) in one transaction. The owner comes from the session; `status` can't be sent. `201` with `AdminPostDetail`. |
| `GET`    | `/admin/posts/:id`         | One post with its blocks (by position), cover and block images: `AdminPostDetail`. |
| `PATCH`  | `/admin/posts/:id`         | Any of the fields, `status`, and optionally the full `blocks` list, all in one transaction (the editor's Save sends everything). At least one key. Returns `AdminPostDetail`. |
| `DELETE` | `/admin/posts/:id`         | Delete the post; its blocks go with it (`ON DELETE CASCADE`). Its images stay in the library. `{ "deleted": true }`. |
| `PUT`    | `/admin/posts/:id/blocks`  | Replace all blocks in one transaction. Returns the new `AdminPostBlock[]`. |

**Fields** (`POST` needs all except the optional ones; `PATCH` takes any): `title` (1–160), `slug` (1–120, lowercase letters, numbers and single dashes, unique), `postType` (`BLOG`/`JOURNAL`), `categoryId`, `excerpt` (1–300), `readTimeMin` (1–120), `location` (≤ 120, optional, `""` → `null`), `isFeatured` (optional, default `false`), `coverMediaId` (optional, `null` for none), `blocks` (1–200).

**Rules**, checked on the post as it will be after the change (current values merged with the request), each reported as a `400 VALIDATION_ERROR` on its field:

- `location` only on `JOURNAL` posts; `isFeatured` only on `BLOG` posts. Changing `postType` doesn't clear them: send `location: null` / `isFeatured: false` along.
- The category's `section` must equal the post's `postType` ("Pick a Journal category"), so changing the type needs a new `categoryId` in the same request.
- `coverMediaId` and every `IMAGE` block's `mediaId` must exist (`details` path `coverMediaId` or `blocks.N.mediaId`).
- A slug used by another post: **`409 SLUG_TAKEN`** with `details: [{ "path": ["slug"], "message": "Another post already uses this slug" }]`, so the editor shows it under the slug field.

**Publishing:** `status: "PUBLISHED"` keeps `published_at` if it is set, otherwise sets it to today. **Unpublishing** (`status: "DRAFT"`) **clears `published_at`** back to `null` (drafts never have a date, docs/database.md#posts); publishing again sets a new date. A draft is never returned by the public routes.

```http
PUT /api/v1/admin/posts/12/blocks
Content-Type: application/json
X-CSRF-Token: ...

{
  "blocks": [
    { "blockType": "P", "content": "Intro paragraph." },
    { "blockType": "H2", "content": "Why I built it" },
    { "blockType": "IMAGE", "mediaId": 41, "content": "My desk in Kyoto" }
  ]
}
```

`blocks` must have at least one item (`400 VALIDATION_ERROR` otherwise). `IMAGE` blocks need `mediaId`, and `content` is their optional caption (≤ 300; `""` → `null`); `H2`, `PRE`, `QUOTE` and `MD` (Markdown source) need `content` (≤ 10 000) and no `mediaId` (`details` path `blocks.N.content` / `blocks.N.mediaId`).

**Paragraphs (`P`)** send either `rich` (formatted, what the admin editor sends) or a plain `content`. `rich` is one paragraph with inline marks only:

```json
{
  "blockType": "P",
  "rich": {
    "type": "doc",
    "content": [{ "type": "paragraph", "content": [
      { "type": "text", "text": "Read the " },
      { "type": "text", "text": "docs", "marks": [{ "type": "bold" }, { "type": "link", "attrs": { "href": "https://example.com" } }] }
    ] }]
  }
}
```

Allowed marks: `bold`, `italic`, `code`, `link` (`href` must be `http:`, `https:` or `mailto:`, ≤ 2 000 chars; other link attributes are dropped). A second paragraph, any other node or mark, an unsafe link, or empty text is a `400` with a `details` path inside `blocks.N.rich` (e.g. `blocks.0.rich.content.0.content.1.marks.1.attrs.href`). `rich` on any other block type: `400` on `blocks.N.rich` ("Only paragraphs can be formatted"). The server stores the plain text in `content` as well. Responses (admin and public `PostBlockItem`) include `rich` (`null` for unformatted and non-paragraph blocks).

```json
{
  "success": true,
  "data": [
    { "id": 301, "position": 0, "blockType": "P", "content": "Intro paragraph.", "rich": null, "media": null },
    { "id": 302, "position": 1, "blockType": "H2", "content": "Why I built it", "rich": null, "media": null },
    { "id": 303, "position": 2, "blockType": "IMAGE", "content": "My desk in Kyoto", "rich": null, "media": { "id": 41, "secureUrl": "https://res.cloudinary.com/...", "width": 1600, "height": 1067, "altText": "..." } }
  ]
}
```

Positions come from the array order (0..n-1); the old blocks are deleted and the new ones written in the same transaction.

### Categories

| Method   | Path                     | Notes                                     |
| -------- | ------------------------ | ----------------------------------------- |
| `GET`    | `/admin/categories?section=BLOG\|JOURNAL` | All categories (or one section), ordered by section then name, with `postCount` counting **all** posts, drafts included (`AdminCategory`). |
| `POST`   | `/admin/categories`      | Create: `{ "name", "section" }` → `201`. |
| `PATCH`  | `/admin/categories/:id`  | **Rename only**: `{ "name" }`. A `section` in the body → `400` ("Section can't be changed"): it is part of the composite foreign key from post. |
| `DELETE` | `/admin/categories/:id`  | `200 { "deleted": true }`; `409 CATEGORY_IN_USE` if it still has posts. |

`name` is trimmed, runs of spaces are collapsed, 1–40 characters (`categoryNameSchema`). Names are unique per section **ignoring case**: "travel" next to "Travel" in Journal → `409 CATEGORY_EXISTS` with `details: [{ "path": ["name"], "message": "A Journal category with that name already exists" }]`; the same name in the other section is fine. Unknown id → `404 CATEGORY_NOT_FOUND`. Renaming changes the name the public `?category=` filter matches, so old filter links stop matching (categories have no slug).

```http
DELETE /api/v1/admin/categories/3
X-CSRF-Token: ...
```

```json
{ "success": false, "error": { "code": "CATEGORY_IN_USE", "message": "This category still has 2 posts. Move them to another category or delete them first." } }
```

### Profile

| Method  | Path              | Notes                      |
| ------- | ----------------- | -------------------------- |
| `GET`   | `/admin/profile`  | The owner's profile fields. |
| `PATCH` | `/admin/profile`  | Update profile fields.     |

```http
PATCH /api/v1/admin/profile
Content-Type: application/json
X-CSRF-Token: ...

{ "tagline": "Building calm software", "photoMediaId": 42 }
```

```json
{ "success": true, "data": { "id": 1, "tagline": "Building calm software", "photo": { "id": 42, "secureUrl": "https://res.cloudinary.com/..." } } }
```

- Both return `AdminProfile`: `id`, `name`, `initials`, `role`, `tagline`, `intro`, `quote`, `email`, `latestTrip`, `resumeUrl`, `photo` (`{ id, secureUrl, width, height, altText }` or `null`). Login fields (`passwordHash`, `failedLoginCount`, `lockedUntil`) are never selected, and are stripped from a `PATCH` body (one with nothing else is `400 Nothing to update`).
- `PATCH` takes any subset (`updateProfileBodySchema`, `shared/src/validators/admin-profile.ts`). Required text: `name` ≤ 80, `initials` 1–4, `role` ≤ 80, `tagline` ≤ 160, `intro` ≤ 600, `email` (a valid address ≤ 254; login doesn't use it). Optional (`""` or `null` → `null`): `quote` ≤ 300, `latestTrip` ≤ 120, `resumeUrl` (`http(s)` only, ≤ 2 000). `photoMediaId`: a media id or `null`; a missing image is `400` on `photoMediaId`.

### Profile lists

Lists: `social-links`, `facts`, `story-paragraphs`, `skills`, `projects`, `experiences`, `services`. Each one has:

| Method   | Path                    | Notes                     |
| -------- | ----------------------- | ------------------------- |
| `GET`    | `/admin/<list>`         | All items, in display order. |
| `POST`   | `/admin/<list>`         | Create an item.           |
| `PATCH`  | `/admin/<list>/:id`     | Update an item.           |
| `DELETE` | `/admin/<list>/:id`     | Delete an item.           |
| `PUT`    | `/admin/<list>/order`   | Save a new display order. Not for `experiences`. |

The order is saved to `sortOrder` (social links, facts, skills, projects, services) or `position` (story paragraphs), taken from the array order. Experiences have no order endpoint (`PUT /admin/experiences/order` is `404`): they are always listed current first, then by `startYear` descending. Creating or renaming a skill to a name already used returns `409 CONFLICT` with `details` on `name`.

- Every list is scoped to the logged-in owner: an id that isn't theirs is `404 RECORD_NOT_FOUND`, like a missing one. A new item goes at the end of the list.
- `POST` needs every required field; `PATCH` takes any subset (at least one). Schemas: `profileListSchemas` in `shared/src/validators/admin-profile.ts`. Items never include `ownerId`, ordering columns or timestamps.
- Fields: **social links** `platform` (`linkedin`, `github`, `mail`, `at-sign`), `handleOrUrl` ≤ 200 (an email address for `mail`; anything with `://` must be `http(s)`). **Facts** `icon`, `label` ≤ 40, `value` ≤ 80. **Story paragraphs** `content` ≤ 2 000. **Skills** `name` ≤ 40 (unique), `icon`, `tone`. **Projects** `name` ≤ 80, `projectType` ≤ 60, `color` (`#RRGGBB`), `url` (optional, `http(s)`), `imageMediaId` (optional; a missing image is `400` on `imageMediaId`; the response adds `image`). **Experiences** `role`, `organization` ≤ 80, `startYear` (1950 to next year), `endYear` (`null` exactly when `isCurrent` is true, and not before `startYear`), `description` (optional, ≤ 600), `isCurrent`. **Services** `label` ≤ 60, `icon`, `tone`. `icon` must be one of `ICON_NAMES` (`shared/src/icons.ts`); `tone` is `BLUE`, `SKY` or `STEEL`.
- The experience years rule is checked on `POST`, and on `PATCH` against the stored row merged with the change (so `{ "isCurrent": false }` on a current role with no end year is `400` on `endYear`).
- `PUT /order`: `ids` (1–200, no repeats) must be exactly the owner's items; a missing or extra id is `409 CONFLICT` ("The list changed. Reload and try again."). The whole order is written in one transaction. It returns the full list in its new order (the same shape as `GET`).

```http
PUT /api/v1/admin/skills/order
Content-Type: application/json
X-CSRF-Token: ...

{ "ids": [7, 3, 5, 1] }
```

```json
{ "success": true, "data": [ { "id": 7, "name": "Go", "icon": "code", "tone": "SKY" }, { "id": 3, "name": "React", "icon": "atom", "tone": "BLUE" }, "…" ] }
```

### Media

| Method   | Path                 | Notes                                                                                   |
| -------- | -------------------- | --------------------------------------------------------------------------------------- |
| `GET`    | `/admin/media`       | The media library; paginated.                                                           |
| `POST`   | `/admin/media/sign`  | Returns a short-lived Cloudinary upload signature.                                      |
| `POST`   | `/admin/media`       | Saves the image after checking it with the Cloudinary Admin API.                        |
| `PATCH`  | `/admin/media/:id`   | Edit the alt text.                                                                      |
| `DELETE` | `/admin/media/:id`   | `409 MEDIA_IN_USE` if a post block uses it. Deletes from Cloudinary after the database delete succeeds. |

```http
POST /api/v1/admin/media/sign
X-CSRF-Token: ...
```

```json
{ "success": true, "data": { "signature": "a1b2...", "timestamp": 1796544000, "folder": "portfolio", "apiKey": "123456789", "cloudName": "...", "allowedFormats": "jpg,png,webp,avif" } }
```

The browser posts the file to `https://api.cloudinary.com/v1_1/<cloudName>/image/upload` with `api_key`, `timestamp`, `signature`, `folder` and `allowed_formats` exactly as returned (they are all signed). Sent with `Cache-Control: no-store`; a signature is valid for one hour.

```http
POST /api/v1/admin/media
Content-Type: application/json
X-CSRF-Token: ...

{ "publicId": "portfolio/desk-setup", "altText": "Desk with a laptop" }
```

`201`:

```json
{ "success": true, "data": { "id": 42, "cloudinaryPublicId": "portfolio/desk-setup", "secureUrl": "https://res.cloudinary.com/...", "width": 2100, "height": 900, "format": "webp", "bytes": 184320, "altText": "Desk with a laptop" } }
```

The server reads `secure_url`, size, format and bytes from the Cloudinary Admin API, never from the body.

| Problem | Response |
| --- | --- |
| No such image on Cloudinary | `404 MEDIA_NOT_FOUND` |
| Asset outside `CLOUDINARY_ROOT_FOLDER` | `400 VALIDATION_ERROR` (the asset is left alone) |
| Not an image, not jpg/png/webp/avif, or over 5 MB | `400 VALIDATION_ERROR`, and the asset is deleted from Cloudinary |
| Already in the library | `409 MEDIA_EXISTS` |

`altText` is optional (trimmed, at most 300 characters, default `""`).

`GET /api/v1/admin/media?page=1&limit=24` (limit 1–100, default 24) lists newest first, with `meta` and where each image is used:

```json
{ "success": true, "data": [ { "id": 42, "cloudinaryPublicId": "portfolio/desk-setup", "secureUrl": "https://res.cloudinary.com/...", "width": 2100, "height": 900, "format": "webp", "bytes": 184320, "altText": "Desk with a laptop", "createdAt": "2026-12-19T10:00:00.000Z", "usedIn": { "ownerPhoto": false, "postCovers": [{ "id": 7, "title": "Kyoto" }], "projects": [], "postBlocks": [{ "postId": 9, "title": "My desk" }] } } ], "meta": { "page": 1, "limit": 24, "total": 1 } }
```

- `PATCH /api/v1/admin/media/:id` with `{ "altText": "..." }` → `200` with the item (without `usedIn`), or `404 MEDIA_NOT_FOUND`.
- `DELETE /api/v1/admin/media/:id` → `200 { "deleted": true }`. Used in a post block → `409 MEDIA_IN_USE`. Owner photo, covers and project images using it are cleared. The Cloudinary asset is deleted afterwards; if that fails, the server logs it and still answers `200`.

See [database.md](database.md#image-uploads-cloudinary) for the full upload flow.

### Subscribers

| Method  | Path                          | Notes                          |
| ------- | ----------------------------- | ------------------------------ |
| `GET`   | `/admin/subscribers`          | Search, filters and pagination, newest first. |
| `PATCH` | `/admin/subscribers/:id`      | Deactivate or reactivate (`isActive`). No `DELETE`: rows are never removed. |
| `GET`   | `/admin/subscribers/export`   | CSV download (not JSON), with the same filters. |

All three are scoped to the logged-in owner and need an admin session; the `PATCH` also needs `X-CSRF-Token`.

**List query** (`listSubscribersQuerySchema`, `shared/src/validators/subscribers.ts`): `q` (part of the email, case-insensitive, ≤ 100), `active` (`true` or `false`), `source` (`BLOG`, `POST` or `ABOUT`), `page` (≥ 1, default 1), `limit` (1–100, default 25). Ordered by `subscribedAt` descending, then `id` descending.

```json
{
  "success": true,
  "data": [{ "id": 88, "email": "reader@example.com", "source": "BLOG", "subscribedAt": "2026-12-01T09:30:00.000Z", "isActive": true }],
  "meta": { "page": 1, "limit": 25, "total": 37, "counts": { "all": 240, "active": 212 } }
}
```

`meta.total` counts the subscribers matching the filters; `meta.counts` covers the whole list whatever the filters (`SubscribersMeta`). Items are `AdminSubscriber` and never include `ownerId`.

```http
PATCH /api/v1/admin/subscribers/88
Content-Type: application/json
X-CSRF-Token: ...

{ "isActive": false }
```

```json
{ "success": true, "data": { "id": 88, "email": "reader@example.com", "source": "BLOG", "subscribedAt": "2026-12-01T09:30:00.000Z", "isActive": false } }
```

The `PATCH` body is exactly `{ "isActive": boolean }`; any other key is `400`. An id that isn't the owner's is `404 SUBSCRIBER_NOT_FOUND`.

The export takes the list's `q`, `active` and `source` (no paging: every matching row) and responds with `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="subscribers-YYYY-MM-DD.csv"` and `Cache-Control: no-store`. Columns: `email,source,subscribedAt,isActive` (ISO 8601 UTC, `true`/`false`), in list order. The file starts with a UTF-8 BOM, uses CRLF line ends and is escaped as in [security.md](security.md#escaping-user-generated-content). Errors (`401`, `400`) are still the JSON envelope.

### Stats

| Method | Path            | Notes                                         |
| ------ | --------------- | --------------------------------------------- |
| `GET`  | `/admin/stats`  | Counts and recently edited posts for the dashboard. |

```json
{
  "success": true,
  "data": {
    "publishedBlogPosts": 21,
    "publishedJournalPosts": 12,
    "drafts": 4,
    "activeSubscribers": 212,
    "newSubscribersLast30Days": 9,
    "recentPosts": [{ "id": 41, "title": "Kyoto, day 3", "slug": "kyoto-day-3", "postType": "JOURNAL", "status": "DRAFT", "publishedAt": null, "isFeatured": false, "category": { "id": 5, "name": "Japan" }, "updatedAt": "2026-12-19T08:12:00.000Z" }]
  }
}
```

- `AdminStats` (`shared/src/admin-stats.ts`). Every number is scoped to the logged-in owner; the six queries run in parallel (`Promise.all`).
- `drafts` counts both types. `newSubscribersLast30Days` counts sign-ups whose `subscribedAt` is within the last 30 days, whether or not they are still active (a resubscribe keeps the original date, so it isn't counted again).
- `recentPosts`: the 5 most recently **edited** posts (`updatedAt` descending), any status, in the same shape as the posts list (`AdminPostListItem`).
- No query parameters; read-only, so no CSRF header.
