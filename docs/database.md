# Database

My-Portfolio stores its data in PostgreSQL and talks to it through Prisma ORM (Prisma 7). See [architecture.md](architecture.md) for where the database fits in the app.

## Stack

- **Prisma** handles the schema, migrations and type-safe queries. The schema lives in `server/prisma/schema.prisma`, and migrations in `server/prisma/migrations`.
- **Driver adapter:** Prisma connects through `@prisma/adapter-pg`, which handles connection pooling.
- **One client:** the app uses a single cached `PrismaClient`. In development it is kept on `globalThis` so hot reload doesn't open a new pool each time.
- **Connection URL:** set in `server/prisma.config.ts` (from `DATABASE_URL`), not in `schema.prisma`.
- **Integrity:** Postgres enforces it through `NOT NULL`, foreign keys, enums and `CHECK` constraints.
- **Validation:** request bodies are validated with Zod before they reach the database.

Prisma models are PascalCase (`PostBlock`). Tables and columns are snake_case (`post_block`, `read_time_min`), which is the naming the SQL below uses.

## Demo data (seed)

`server/prisma/seed.ts` fills an empty development database with demo content: one site owner ("Alex Morgan", `hello@example.com`) with a full profile, 5 categories, and 9 posts (3 featured blog posts, 4 journal posts, and 1 journal draft that must never appear publicly). It has no images.

- Run it with `npm run db:seed -w server` (it's registered as `migrations.seed` in `prisma.config.ts`, so `npx prisma migrate reset` also runs it).
- It does nothing if a site owner already exists, so it never mixes with real content.
- The seeded owner's `passwordHash` is a placeholder that can never verify: nobody can log in to the admin with seed data.
- Tests don't use it; they seed what they need into the `_test` database.

## Data model

There are 14 tables. Every table has an integer identity primary key `id` and `createdAt` / `updatedAt` timestamps. (The ER diagram below writes each primary key as `id`; the source diagram called them `owner_id`, `post_id` and so on, which is the same column. Foreign keys keep the `<table>_id` names.)

Every relationship is one-to-many. `SiteOwner` is the root: the profile lists, posts, subscribers and sessions all belong to it through `ownerId`.

```mermaid
erDiagram
    SITE_OWNER ||--o{ SOCIAL_LINK      : "has"
    SITE_OWNER ||--o{ PROFILE_FACT     : "has"
    SITE_OWNER ||--o{ STORY_PARAGRAPH  : "tells"
    SITE_OWNER ||--o{ SKILL            : "has"
    SITE_OWNER ||--o{ PROJECT          : "built"
    SITE_OWNER ||--o{ EXPERIENCE       : "worked"
    SITE_OWNER ||--o{ SERVICE          : "offers"
    SITE_OWNER ||--o{ POST             : "writes"
    SITE_OWNER ||--o{ SUBSCRIBER       : "collects"
    SITE_OWNER ||--o{ ADMIN_SESSION    : "logs in with"
    CATEGORY   ||--o{ POST             : "classifies"
    POST       ||--|{ POST_BLOCK       : "is made of"
    MEDIA      |o--o{ SITE_OWNER       : "is photo of"
    MEDIA      |o--o{ POST             : "is cover of"
    MEDIA      |o--o{ PROJECT          : "is image of"
    MEDIA      |o--o{ POST_BLOCK       : "is shown in"

    SITE_OWNER {
        int         id PK
        varchar     name
        varchar     initials
        varchar     role
        varchar     tagline
        text        intro
        varchar     quote
        citext      email UK
        int         photo_media_id FK "nullable"
        varchar     resume_url
        varchar     latest_trip
        varchar     password_hash "argon2id"
        int         failed_login_count
        timestamptz locked_until "nullable"
    }
    ADMIN_SESSION {
        int         id PK
        int         owner_id FK
        varchar     token_hash UK "SHA-256 of refresh token"
        varchar     previous_token_hash UK "nullable; rotated-away token"
        timestamptz expires_at
        timestamptz last_used_at
        varchar     ip_address
        varchar     user_agent
    }
    MEDIA {
        int         id PK
        varchar     cloudinary_public_id UK
        varchar     secure_url
        int         width
        int         height
        varchar     format "jpg | png | webp | avif"
        int         bytes
        varchar     alt_text
    }
    SOCIAL_LINK {
        int     id PK
        int     owner_id FK
        varchar platform "linkedin | github | mail | at-sign"
        varchar handle_or_url
        int     sort_order
    }
    PROFILE_FACT {
        int     id PK
        int     owner_id FK
        varchar icon
        varchar label "Based in, Currently, Next trip"
        varchar value
        int     sort_order
    }
    STORY_PARAGRAPH {
        int     id PK
        int     owner_id FK
        int     position
        text    content
    }
    SKILL {
        int     id PK
        int     owner_id FK
        varchar name UK
        varchar icon
        enum    tone "BLUE | SKY | STEEL"
        int     sort_order
    }
    PROJECT {
        int     id PK
        int     owner_id FK
        int     image_media_id FK "nullable"
        varchar name
        varchar project_type "E-commerce, Blog CMS"
        varchar color
        varchar url
        int     sort_order
    }
    EXPERIENCE {
        int     id PK
        int     owner_id FK
        varchar role
        varchar organization
        int     start_year
        int     end_year "NULL = present"
        text    description
        boolean is_current
    }
    SERVICE {
        int     id PK
        int     owner_id FK
        varchar label
        varchar icon
        enum    tone "BLUE | SKY | STEEL"
        int     sort_order
    }
    CATEGORY {
        int     id PK
        varchar name
        enum    section "BLOG | JOURNAL"
    }
    POST {
        int     id PK
        int     owner_id FK
        int     category_id FK
        int     cover_media_id FK "nullable"
        varchar slug UK
        enum    post_type "BLOG | JOURNAL"
        enum    status "DRAFT | PUBLISHED"
        varchar title
        varchar excerpt
        date    published_at "NULL while DRAFT"
        int     read_time_min
        boolean is_featured
        varchar location "journal only, nullable"
    }
    POST_BLOCK {
        int     id PK
        int     post_id FK
        int     media_id FK "only for IMAGE blocks"
        int     position
        enum    block_type "P | H2 | PRE | QUOTE | MD | IMAGE"
        text    content "text, or caption for IMAGE"
        jsonb   rich "paragraph formatting, P only"
    }
    SUBSCRIBER {
        int         id PK
        int         owner_id FK
        citext      email UK
        enum        source "BLOG | POST | ABOUT"
        timestamptz subscribed_at
        boolean     is_active
    }
```

Groups at a glance:

| Group    | Tables                                                                                          |
| -------- | ----------------------------------------------------------------------------------------------- |
| Core     | `SiteOwner` (the owner), `Post` (their writing)                                                 |
| Profile  | `SocialLink`, `ProfileFact`, `StoryParagraph`, `Skill`, `Project`, `Experience`, `Service`      |
| Writing  | `Post`, `Category`, `PostBlock`                                                                 |
| Readers  | `Subscriber`                                                                                    |
| Admin    | `AdminSession`, `Media`                                                                         |

### Where each page's data comes from

| Page        | Section                                   | Tables                                     |
| ----------- | ----------------------------------------- | ------------------------------------------ |
| Home        | Hero (name, role, intro, socials)         | `SiteOwner`, `SocialLink`                  |
| Home        | About card                                | `SiteOwner`                                |
| Home        | Skills, Projects, Experience, Services    | `Skill`, `Project`, `Experience`, `Service` |
| Home        | Featured carousel                         | `Post` (published, `isFeatured`)           |
| Home        | "From the journal": latest 3              | `Post` (`JOURNAL`)                         |
| Blog        | Post list, category filter, newsletter    | `Post` (`BLOG`), `Category`, `Subscriber`  |
| About       | Intro and quote                           | `SiteOwner`                                |
| About       | Fact pills, My story                      | `ProfileFact`, `StoryParagraph`            |
| About       | Journal with type filter and counts       | `Post` (`JOURNAL`), `Category`             |
| Post        | Header (title, date, read time, location) | `Post`                                     |
| Post        | Body                                      | `PostBlock`, `Media`                       |
| Post        | Keep reading, Subscribe                   | `Post` (computed), `Subscriber`            |
| Admin       | All management pages                      | See [admin.md](admin.md)                   |

### Not stored

These are shown on the site but derived from other data, so they get no table:

- **"Keep reading":** 3 other published posts of the same type, queried on demand.
- **Counts next to filter pills:** counted per category.
- **"All" / "All Posts" filter:** means "no filter"; it is not a category row.
- **Navigation links** (Home, Blog, About): fixed, kept in code.

### Owner and profile

The site belongs to one owner: `site_owner` holds exactly one row.

| Model              | Fields                                                                                                                             |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| **SiteOwner**      | `name`, `initials`, `role`, `tagline`, `intro`, `quote`, `email`, `latestTrip`, `resumeUrl`, `photoMediaId` (nullable). Login fields: `passwordHash`, `failedLoginCount`, `lockedUntil` (nullable). |
| **SocialLink**     | `platform` (`linkedin`, `github`, `mail` or `at-sign`; also picks the icon), `handleOrUrl`, `sortOrder`.                           |
| **ProfileFact**    | `icon`, `label` (e.g. "Based in", "Currently", "Next trip"), `value`, `sortOrder`.                                                 |
| **StoryParagraph** | `position`, `content`. One paragraph of "how I got here".                                                                          |
| **Skill**          | `name` (unique), `icon`, `tone`, `sortOrder`.                                                                                      |
| **Project**        | `name`, `projectType` (e.g. "E-commerce", "Blog CMS"), `color`, `url`, `imageMediaId` (nullable), `sortOrder`.                     |
| **Experience**     | `role`, `organization`, `startYear`, `endYear` (null = present), `description`, `isCurrent`.                                       |
| **Service**        | `label`, `icon`, `tone`, `sortOrder`.                                                                                              |

- `tone` is a shared enum `Tone` (`BLUE`, `SKY` or `STEEL`) that picks the colour for skill and service chips.
- **Ordering:** lists the owner reorders by drag and drop use `sortOrder` (socials, facts, skills, projects, services). Story paragraphs use `position`. Experience has no order column: it is shown current first, then by `startYear` descending.
- `passwordHash` is an Argon2id hash (see [auth.md](auth.md#passwords)). The plain password is never stored.
- All profile lists belong to the owner through `ownerId`.

### Posts

Blog posts and journal entries share one **Post** table, because both have the same shape (title, excerpt, date, read time). Each post belongs to the owner through `ownerId`.

| Field          | Notes                                                       |
| -------------- | ----------------------------------------------------------- |
| `ownerId`      | The owner who wrote it. Used for admin scoping.             |
| `postType`     | Enum `BLOG` or `JOURNAL`. Tells the two sections apart.     |
| `status`       | Enum `DRAFT` or `PUBLISHED`. Controls visibility.           |
| `slug`         | Unique.                                                     |
| `title`        |                                                             |
| `excerpt`      |                                                             |
| `publishedAt`  | Null while `DRAFT`. Publishing sets today's date if empty; unpublishing clears it (see [api.md](api.md#posts)). |
| `readTimeMin`  |                                                             |
| `isFeatured`   | Blog only.                                                  |
| `location`     | Optional, journal only.                                     |
| `categoryId`   | Exactly one category.                                       |
| `coverMediaId` | Optional cover image.                                       |

**Category** serves both sections, with a `section` enum (`BLOG` or `JOURNAL`). Each post belongs to exactly one category, and its type must match the category's section.

A post's body is stored as ordered **PostBlock** rows: `postId`, `position`, a `blockType` enum, `content` and, for paragraphs, `rich`.

**Rich paragraphs.** `rich` (`JSONB`, nullable) holds a paragraph's formatting as a Tiptap / ProseMirror document: exactly one paragraph of text nodes with the marks `bold`, `italic`, `code` and `link` (`href` http, https or mailto only). The API validates it with `richParagraphSchema` (`shared/src/validators/rich-text.ts`) before every write, and stores the paragraph's plain text in `content` too (`richToPlainText`), so `content` is never null for a paragraph and plain-text paragraphs written before `rich` existed (and the seed) still work. Added by migration `20261219160000_post_block_rich`.

**Markdown blocks.** `MD` stores Markdown source in `content` (≤ 10 000 characters, like the other text blocks). The existing CHECKs already fit it: `content` required, no `media_id`, no `rich`. It is rendered on the client (see [security.md](security.md#escaping-user-generated-content)); the database and API treat it as plain text. Added by migration `20261219180000_post_block_md` (`ALTER TYPE "BlockType" ADD VALUE 'MD'`).

| `blockType` | What it is        | `content`              | `mediaId` |
| ----------- | ----------------- | ---------------------- | --------- |
| `P`         | Paragraph         | Required               | Null      |
| `H2`        | Subheading        | Required               | Null      |
| `PRE`       | Code              | Required               | Null      |
| `QUOTE`     | Pull quote        | Required               | Null      |
| `MD`        | Markdown          | Required (Markdown)    | Null      |
| `IMAGE`     | Image in the body | Optional caption       | Required  |

Every post has **at least one block** (the diagram's `POST ||--|{ POST_BLOCK`). Postgres can't check this across rows easily, so it is enforced by the shared Zod schema (`blocks` has at least one item) and by the service, which always writes a post and its blocks together (see [Transactions](#transactions)). The admin editor starts a new post with one empty paragraph block.

### Subscribers

**Subscriber** stores newsletter sign-ups: `ownerId`, `email`, a `source` enum (`BLOG`, `POST` or `ABOUT`: the page the form was on), `subscribedAt` and `isActive`. Unsubscribing sets `isActive` to false; the row is never deleted.

The public sign-up never sends an owner: the server fills `ownerId` with the single owner's id.

### Admin sessions

**AdminSession** stores owner logins: `ownerId`, `tokenHash`, `expiresAt`, `lastUsedAt`, `ipAddress` and `userAgent`. `tokenHash` is the SHA-256 of the current refresh token; the raw token is never stored. The access token (a JWT) points to the session through its `sid` claim. `previousTokenHash` (nullable, unique) is the SHA-256 of the refresh token rotated away last; seeing it again means the token was reused, and the session is deleted (see [auth.md](auth.md#refresh-and-logout)). Migration `20261219120000_add_admin_session_previous_token_hash`.

### Media

**Media** stores every image uploaded to Cloudinary: `cloudinaryPublicId` (unique), `secureUrl`, `width`, `height`, `format`, `bytes` and `altText`.

Other tables reference a Media row instead of storing raw URLs:

- `SiteOwner.photoMediaId`
- `Post.coverMediaId`
- `Project.imageMediaId`
- `PostBlock.mediaId`

### Delete rules

| Relationship                                                        | On delete  | Effect                                                                     |
| ------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------- |
| Post → PostBlock                                                    | `CASCADE`  | Deleting a post deletes its blocks.                                        |
| Category → Post                                                     | `RESTRICT` | A category that still has posts can't be deleted.                          |
| SiteOwner → AdminSession                                            | `CASCADE`  | Deleting the owner deletes their sessions.                                 |
| Media → SiteOwner.photoMediaId, Post.coverMediaId, Project.imageMediaId | `SET NULL` | Deleting the image clears the reference.                               |
| Media → PostBlock.mediaId                                           | `RESTRICT` | An image still used in a post body can't be deleted until that block is removed. |
| SiteOwner → profile lists, Post, Subscriber                         | `RESTRICT` | The owner row is never deleted in practice; this stops it happening by accident. |

## Constraints

Prisma can't express these, so they are written by hand in the migration SQL.

**CHECK constraints**

- `read_time_min > 0`
- block and story paragraph `position >= 0`; every `sort_order >= 0`
- `start_year <= end_year`, and `(end_year IS NULL) = is_current`
- `location` only on `JOURNAL` posts; `is_featured` only on `BLOG` posts
- `published_at IS NOT NULL` when `status = 'PUBLISHED'`
- `media_id IS NOT NULL` exactly when `block_type = 'IMAGE'`
- `content IS NOT NULL` when `block_type <> 'IMAGE'` (an image's caption is optional)
- `rich IS NULL OR block_type = 'P'` (`post_block_rich_paragraph_only`)
- media `width`, `height` and `bytes > 0`
- media `format IN ('jpg', 'png', 'webp', 'avif')`
- `failed_login_count >= 0`
- session `expires_at > created_at`

**Keys**

- A composite foreign key `post (category_id, post_type) → category (id, section)`, so a post's type always matches its category's section. This needs a unique constraint on `category (id, section)` and one shared `Section` enum for both columns. Prisma can express this one (a relation on two fields, with `onUpdate: Restrict`), so it lives in `schema.prisma`, not the hand-written SQL; see [database-setup.md](database-setup.md).
- Unique `(post_id, position)` on `post_block`.
- Unique `(owner_id, position)` on `story_paragraph`.
- Unique `(name, section)` on `category`, plus a hand-written unique index on `(lower(name), section)` (migration `20261219150000_category_name_case_insensitive`), so names are unique ignoring case: the public `?category=` filter matches names case-insensitively. A category's `section` never changes (the composite foreign key from post); the admin API only renames.
- Unique `name` on `skill`.

**Case-insensitive emails:** `site_owner.email` and `subscriber.email` use the `citext` type, so uniqueness ignores case.

## Indexes

| Index                                                                      | Used for                                                                 |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Unique `post.slug`                                                         | Looking up a post by URL.                                                |
| Unique `subscriber.email`                                                  | Sign-up upsert, no duplicates.                                           |
| Unique `media.cloudinary_public_id`                                        | One row per Cloudinary asset.                                            |
| Unique `admin_session.token_hash`                                          | Session lookup on refresh. (Admin requests look the session up by id.)   |
| `post (status, post_type, published_at DESC)`                              | Public blog and journal lists, and "Keep reading".                       |
| `post (category_id)`                                                       | Filter pills and per-category counts.                                    |
| Partial `post (published_at DESC) WHERE is_featured AND status = 'PUBLISHED'` | The home carousel.                                                    |
| `admin_session (expires_at)`                                               | Cleaning up expired sessions.                                            |
| Every foreign key used in a `WHERE` or join (`owner_id`, `post_id`, the media ids) | Postgres doesn't index foreign keys automatically.               |

## Admin access

### Secret admin path

The admin area lives under a hard-to-guess path read from the `ADMIN_PATH` environment variable, for example `/studio-7f3k9`. The path:

- is not linked anywhere,
- is left out of the sitemap,
- is served with `X-Robots-Tag: noindex`.

The secret path only hides the admin area. The password, JWT and session are what actually protect it.

### Login, tokens and middleware

The full flow is in [auth.md](auth.md). What it means for the database:

- **Login** checks `lockedUntil`, verifies the password against `passwordHash` with Argon2id, and on failure increments `failedLoginCount` (at 5, `lockedUntil` is set 15 minutes ahead). A success resets `failedLoginCount` and inserts an AdminSession row.
- **Access token:** a 15-minute JWT whose `sid` claim is the AdminSession id. It is not stored.
- **Refresh token:** a random 32-byte value valid for 7 days. Only its SHA-256 hash is stored, in `tokenHash`, with `expiresAt`. Each refresh rotates it: a new hash replaces the old one and `expiresAt` moves forward.
- **Middleware** (`requireAdmin`) verifies the JWT, then loads the AdminSession by `sid`. A deleted or expired session gets a `401`, and the database is never queried for the requested record. On success it updates `lastUsedAt`.
- **Logout** deletes the session row. A password change deletes every other session. Reuse of a rotated-away refresh token deletes the session.

### Owner scoping

Every admin query puts the session's owner id in the `WHERE` clause itself. A request for a record outside that scope returns the same `404` as a missing one.

### What the owner can manage

From the admin pages, the owner can:

- create, edit, publish/unpublish and delete posts (blog and journal), and reorder their blocks
- manage categories
- edit the profile, social links, facts, story, skills, projects, experience and services
- view and export subscribers, and deactivate them
- upload, replace and delete images

## Public access

Public routes are read-only. They return only `PUBLISHED` posts and only public fields: profile, posts, blocks, categories and media URLs. They never return `passwordHash`, sessions or subscriber data.

The only public write is the newsletter sign-up. It is an upsert on `email`, so a double submit or a re-subscribe never creates a duplicate.

## Image uploads (Cloudinary)

Images are uploaded from the admin pages with signed uploads:

1. The browser calls `POST /api/v1/admin/media/sign`. The server checks the session and returns a short-lived Cloudinary signature, timestamp and folder (for example `portfolio/`).
2. The browser uploads the file directly to Cloudinary with that signature. `CLOUDINARY_API_SECRET` stays on the server and is never sent to the browser.
3. The browser sends the returned `public_id` to `POST /api/v1/admin/media`. The server fetches the asset's details from the Cloudinary Admin API instead of trusting the browser's copy, and only then saves the Media row.

Allowed types are jpg, png, webp and avif, up to 5 MB (`MEDIA_ALLOWED_FORMATS`, `MEDIA_MAX_BYTES` in `shared/src/validators/media.ts`).

- Uploads go only to `CLOUDINARY_ROOT_FOLDER` (e.g. `portfolio`): the folder and the allowed formats are part of the signature.
- `POST /admin/media` refuses an asset outside that folder (it isn't ours to claim or delete).
- An asset in the folder that fails the checks (not an image, wrong format, over 5 MB) is deleted from Cloudinary, so rejected uploads don't pile up.
- Uploads that succeed but are never registered (the tab closed before `POST /admin/media`) stay in Cloudinary. There is no cleanup job yet.
- The code is in `server/src/lib/cloudinary.ts` (the only module that uses the SDK) and `server/src/services/media.ts`.

Deleting a Media row also deletes the asset from Cloudinary, after the database delete succeeds. If the row is still referenced by a post block, the `RESTRICT` rule stops the delete and the Cloudinary asset is kept.

## Transactions

Saving a post runs in a single transaction: the post row and its full set of blocks (at least one) are written together. Old blocks are replaced, not left behind. Creating a post works the same way, so a post never exists without a block.

## Optional: Row-Level Security

Postgres Row-Level Security can be added as a second layer behind the API checks. The public database role:

- can only `SELECT` published content,
- can `INSERT` / `UPDATE` only on `subscriber`,
- has no access to `admin_session` or password fields.
