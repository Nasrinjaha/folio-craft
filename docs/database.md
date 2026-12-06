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

## Data model

Every table has an integer identity primary key `id` and `createdAt` / `updatedAt` timestamps.

```
SiteOwner ─┬─< SocialLink, ProfileFact, StoryParagraph, Skill, Project, Experience, Service
           └─< AdminSession

Category ─< Post ─< PostBlock

Media ◁── SiteOwner.photoMediaId, Post.coverMediaId, Project.imageMediaId, PostBlock.mediaId

Subscriber   (stands alone)
```

### Owner and profile

The site belongs to one owner.

| Model              | Fields                                                                                                                             |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| **SiteOwner**      | name, initials, role, tagline, intro, quote, email, latest trip, résumé URL, `photoMediaId`. Login fields: `passwordHash`, `failedLoginCount`, `lockedUntil`. |
| **SocialLink**     | A link to one of the owner's social profiles.                                                                                      |
| **ProfileFact**    | A label/value pair.                                                                                                                |
| **StoryParagraph** | One paragraph of the owner's story, ordered by `position`.                                                                         |
| **Skill**          | One skill.                                                                                                                         |
| **Project**        | One project, with `imageMediaId`.                                                                                                  |
| **Experience**     | Start year, nullable end year, `isCurrent`.                                                                                        |
| **Service**        | One service offered.                                                                                                               |

`passwordHash` is a bcrypt hash (cost 12). The plain password is never stored. All the profile lists belong to the owner through `ownerId`.

### Posts

Blog posts and journal entries share one **Post** table.

| Field          | Notes                                                       |
| -------------- | ----------------------------------------------------------- |
| `postType`     | Enum `BLOG` or `JOURNAL`. Tells the two sections apart.     |
| `status`       | Enum `DRAFT` or `PUBLISHED`. Controls visibility.           |
| `slug`         | Unique.                                                     |
| `title`        |                                                             |
| `excerpt`      |                                                             |
| `publishedAt`  | Null while `DRAFT`.                                         |
| `readTimeMin`  |                                                             |
| `isFeatured`   | Blog only.                                                  |
| `location`     | Optional, journal only.                                     |
| `categoryId`   | Exactly one category.                                       |
| `coverMediaId` | Optional cover image.                                       |

**Category** serves both sections, with a `section` enum (`BLOG` or `JOURNAL`). Each post belongs to exactly one category, and its type must match the category's section.

A post's body is stored as ordered **PostBlock** rows: `postId`, `position`, a `blockType` enum (`P`, `H2`, `PRE`, `QUOTE` or `IMAGE`) and the block content. An `IMAGE` block points to a Media row through `mediaId`.

### Subscribers

**Subscriber** stores newsletter sign-ups: `email`, a `source` enum (`BLOG`, `POST` or `ABOUT`), `subscribedAt` and `isActive`. Unsubscribing sets `isActive` to false; the row is never deleted.

### Admin sessions

**AdminSession** stores owner logins: `ownerId`, `tokenHash`, `expiresAt`, `lastUsedAt`, `ipAddress` and `userAgent`. `tokenHash` is the SHA-256 of the current refresh token; the raw token is never stored. The access token (a JWT) points to the session through its `sid` claim. Detecting reuse of a rotated-away refresh token also needs the previous hashes; how they are stored is TBD (see [auth.md](auth.md#refresh-and-logout)).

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

## Constraints

Prisma can't express these, so they are written by hand in the migration SQL.

**CHECK constraints**

- `read_time_min > 0`
- block and story paragraph `position >= 0`
- `start_year <= end_year`, and `(end_year IS NULL) = is_current`
- `location` only on `JOURNAL` posts; `is_featured` only on `BLOG` posts
- `published_at IS NOT NULL` when `status = 'PUBLISHED'`
- `media_id IS NOT NULL` exactly when `block_type = 'IMAGE'`
- media `width`, `height` and `bytes > 0`
- `failed_login_count >= 0`
- session `expires_at > created_at`

**Keys**

- A composite foreign key `post (category_id, post_type) → category (id, section)`, so a post's type always matches its category's section. This needs a unique constraint on `category (id, section)`.
- Unique `(post_id, position)` on `post_block`.
- Unique `(owner_id, position)` on `story_paragraph`.
- Unique `(name, section)` on `category`.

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

- **Login** checks `lockedUntil`, verifies the password against `passwordHash` with bcrypt, and on failure increments `failedLoginCount` (at 5, `lockedUntil` is set 15 minutes ahead). A success resets `failedLoginCount` and inserts an AdminSession row.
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

Allowed types are jpg, png, webp and avif, with a size limit (for example 5 MB).

Deleting a Media row also deletes the asset from Cloudinary, after the database delete succeeds. If the row is still referenced by a post block, the `RESTRICT` rule stops the delete and the Cloudinary asset is kept.

## Transactions

Saving a post runs in a single transaction: the post row and its full set of blocks are written together. Old blocks are replaced, not left behind.

## Optional: Row-Level Security

Postgres Row-Level Security can be added as a second layer behind the API checks. The public database role:

- can only `SELECT` published content,
- can `INSERT` / `UPDATE` only on `subscriber`,
- has no access to `admin_session` or password fields.
