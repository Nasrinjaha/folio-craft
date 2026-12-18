# Admin

The admin area is where the site owner manages all content. It is gated by the `ADMIN` role on both the server and the client. See [auth.md](auth.md) for login and sessions, [api.md](api.md#admin-routes) for the endpoints, and [ui.md](ui.md#admin-area-layout-patterns) for the layout patterns.

## Where it lives

- On the client, the admin UI is a route group under the secret path from `ADMIN_PATH` (for example `/studio-7f3k9`), not under a guessable `/admin`. Below, `<admin>` stands for that path.
- The admin pages are lazy-loaded as a separate bundle, so none of their code ships with the public site.
- The public site has no links to the admin area. The path is left out of the sitemap and served with `X-Robots-Tag: noindex`.
- The admin UI only calls the admin API routes under `/api/v1/admin`.

**How the path stays out of the public bundle:**

- The client reads `ADMIN_PATH` from `client/.env` at build time. It has the same value as `server/.env` and is deliberately **not** `VITE_`-prefixed. `client/vite.config.ts` validates it with the server's rule (a bad value fails the build; an empty one disables the admin area with a warning) and puts only its SHA-256 into the bundle as `__ADMIN_PATH_HASH__`.
- The router has no admin route. The `*` route (`client/src/pages/catch-all-page.tsx`) hashes the first path segment (`client/src/lib/admin-gate.ts`, only for segments shaped like an admin path). On a match it lazy-loads `client/src/admin/admin-app.tsx`; anything else is "Page not found".
- The admin chunk's file name (`admin-app-….js`) shows that an admin area exists, but not where.
- The host must serve `index.html` for unknown paths (SPA fallback), and should add `X-Robots-Tag: noindex` on the admin path. The admin app always renders `<meta name="robots" content="noindex, nofollow">` as well.

## Access

1. Visiting `<admin>` while logged out shows the password page.
2. After login, and on every load, the client calls `GET /api/v1/admin/auth/me`. If it fails (after one refresh attempt), the password page is shown again.
3. The client-side role check only decides which UI is shown.
4. Every admin action is authorised on the server by `requireAdmin` (a valid JWT, a live session and the `ADMIN` role) before any query runs.

The secret path only hides the area. The password and session protect it.

## What the admin never sees

- The password hash, session tokens or refresh tokens.
- The Cloudinary API secret or any other server secret.

These are never included in any API response, even to the owner. Subscriber emails appear only inside the admin area and the CSV export, never on public routes.

## Pages

All pages sit inside the admin shell (side navigation and top bar; `client/src/admin/components/admin-shell.tsx`). Until each page is built, its route shows a "Coming soon" placeholder (`client/src/admin/pages/placeholder-page.tsx`), and unknown admin paths show an admin "Page not found". Every page shows a loading state while it fetches, and a `401` on any request sends the owner back to the password page.

### Password page

| | |
| --- | --- |
| **Route** | `<admin>` when logged out |
| **API** | `POST /admin/auth/login`, `GET /admin/auth/me` |
| **Empty state** | n/a |
| **Error states** | Wrong password: "Invalid password" under the field. Locked (`423`): a lockout message telling the owner to try again later; the form is disabled for 15 minutes (the server doesn't say when the lock ends) or until a reload. Rate limited (`429`): "Too many attempts, try again shortly." Network or server error: "Something went wrong. Please try again." The field is cleared after each error. |
| **Built** | `client/src/admin/pages/password-page.tsx`. The session check is `useAdminSession` (`client/src/admin/hooks/use-admin-session.ts`). |

### Dashboard

| | |
| --- | --- |
| **Route** | `<admin>` (logged in) |
| **API** | `GET /admin/stats`, `GET /admin/posts?sort=updatedAt&limit=5` |
| **Shows** | Stat cards for published posts, drafts, journal entries and active subscribers, plus recent posts linking to the editor. |
| **Empty state** | No posts yet: zero counts and a "Write your first post" button. |
| **Error states** | Stats or posts fail to load: the affected card shows an error with a retry button; the rest of the page still works. |
| **TBD** | More metrics, such as page views. |

### Posts list

| | |
| --- | --- |
| **Route** | `<admin>/posts` |
| **API** | `GET /admin/posts` (filters: `status`, `type`, `category`, search; paginated), `GET /admin/categories`, `DELETE /admin/posts/:id` |
| **Shows** | A table of blog posts and journal entries with title, type, category, status badge (Draft / Published), published date and row actions (edit, preview, delete). |
| **Empty state** | No posts: "No posts yet" and a "New post" button. Filters match nothing: "No posts match these filters" and a clear-filters link. |
| **Error states** | List fails to load: inline error with retry. Delete fails: error toast; the row stays. |

### Post editor

| | |
| --- | --- |
| **Route** | `<admin>/posts/new`, `<admin>/posts/:id` |
| **API** | `GET /admin/posts/:id`, `POST /admin/posts`, `PATCH /admin/posts/:id`, `PUT /admin/posts/:id/blocks`, `DELETE /admin/posts/:id`, `GET /admin/categories`, `GET /admin/media` (picker), media upload endpoints |
| **Fields** | Type (blog / journal), title, slug, excerpt, category, read time, cover image, location (journal only), featured flag (blog only), status. |
| **Body** | Blocks (paragraph, heading, code, quote, image) that can be added, reordered by drag and drop and removed. Image blocks pick from the media library or upload a new image, and can have a caption. A post always keeps at least one block: the last one can't be removed. |
| **Actions** | Save as draft, Publish / Unpublish (publishing sets the published date), Preview, Delete. |
| **Preview** | Renders the post with the same components as the public post page, so it looks exactly as it will when published. Works for drafts. |
| **Empty state** | New post: empty form with one empty paragraph block. |
| **Error states** | Validation (`400`): inline errors on each field. Slug taken (`409 SLUG_TAKEN`): error on the slug field. Post not found (`404`): "This post doesn't exist" with a link back to the list. Save fails: error toast; the form keeps the owner's changes. |
| **TBD** | Autosaving drafts; scheduled publishing. |

Saving a post with new fields and blocks writes both in one transaction (see [database.md](database.md#transactions)).

### Categories

| | |
| --- | --- |
| **Route** | `<admin>/categories` |
| **API** | `GET /admin/categories`, `POST /admin/categories`, `PATCH /admin/categories/:id`, `DELETE /admin/categories/:id` |
| **Shows** | Categories grouped by section (Blog, Journal), with post counts. Add, rename and delete. |
| **Empty state** | A section with no categories: "No categories yet" and an add button. |
| **Error states** | Name already used in that section, ignoring case (`409 CATEGORY_EXISTS`): inline error under the name. Delete a category with posts (`409 CATEGORY_IN_USE`): the dialog explains that its posts must be moved or deleted first, and shows how many there are (drafts included); its Delete button is disabled. |
| **Built** | `client/src/admin/pages/categories-page.tsx`: Blog / Journal tabs (the tab is kept in `?section=journal`), a table with post counts, Add and Rename in one dialog (`components/categories/category-form-dialog.tsx`; the section is shown but can't change), Delete through `ConfirmDialog`. Every create, rename and delete shows a top-right toast: success, or the error message. Hooks: `hooks/use-categories.ts`. |

### Profile

| | |
| --- | --- |
| **Route** | `<admin>/profile` |
| **API** | `GET` / `PATCH /admin/profile`; for each list (`social-links`, `facts`, `story-paragraphs`, `skills`, `projects`, `experiences`, `services`): `GET`, `POST`, `PATCH /:id`, `DELETE /:id`, and `PUT /order` (all but `experiences`); `GET /admin/media` for the photo and project images |
| **Shows** | Profile fields (name, role, tagline, intro, quote, email, latest trip, photo, résumé link), then one section per list. Each list item can be added, edited and deleted, and reordered by drag and drop, except experience, which is sorted automatically (current first, then newest start year). Skills and services pick an icon and a tone (Blue, Sky, Steel); projects have a type, colour, link and image; social links pick a platform (LinkedIn, GitHub, Mail, @). |
| **Empty state** | A list with no items: a short prompt and an add button. |
| **Error states** | Validation: inline errors. Duplicate skill name (`409`): inline error on the name. Reorder fails: the list snaps back to its saved order and an error toast is shown. |

### Media library

| | |
| --- | --- |
| **Route** | `<admin>/media` |
| **API** | `GET /admin/media`, `POST /admin/media/sign`, upload to Cloudinary, `POST /admin/media`, `PATCH /admin/media/:id`, `DELETE /admin/media/:id` |
| **Shows** | A grid of images with a signed-upload dropzone and upload progress. Selecting an image shows its details, editable alt text, and where it is used. |
| **Empty state** | No images: the dropzone with "Upload your first image". |
| **Error states** | Wrong type or too large: rejected before upload with the allowed types (jpg, png, webp, avif) and size limit. Upload or verification fails: error on that tile, with retry. Delete an image used in a post (`409 MEDIA_IN_USE`): the dialog names the posts that use it; it can't be deleted until removed from them. |
| **Built** | `client/src/admin/pages/media-page.tsx` with `components/media/` (`upload-dropzone`, `media-grid`, `media-details`) and `hooks/use-media.ts`. "Where it is used" is the `usedIn` field of `GET /admin/media`. Selecting an image opens a side panel (above the grid on small screens). The delete dialog also says which references (profile photo, covers, projects) will be cleared. |

**MediaPicker** (`client/src/admin/components/media/media-picker.tsx`): a dialog to choose a library image or upload a new one (selected automatically), for the post editor, profile photo and project images. Props: `open`, `onOpenChange`, `onSelect(item)`, `title`. The confirm dialog is `client/src/admin/components/confirm-dialog.tsx`.

### Subscribers

| | |
| --- | --- |
| **Route** | `<admin>/subscribers` |
| **API** | `GET /admin/subscribers` (search, pagination), `PATCH /admin/subscribers/:id`, `GET /admin/subscribers/export` |
| **Shows** | A table with email, sign-up source, sign-up date and active status. Deactivate a subscriber; export the list as CSV. |
| **Empty state** | No subscribers: "No subscribers yet". Search matches nothing: "No subscribers match". |
| **Error states** | List fails: inline error with retry. Export fails: error toast. |

### Account

| | |
| --- | --- |
| **Route** | `<admin>/account`; logout is also in the top bar |
| **API** | `PUT /admin/auth/password`, `POST /admin/auth/logout` |
| **Shows** | Change password (current password, new password, confirm). Changing it logs out every other device. Log out. |
| **Error states** | Wrong current password: inline error. New password under 12 or over 128 characters: inline error. |

## UI patterns

See [ui.md](ui.md#admin-area-layout-patterns).

- An admin shell with side navigation and a top bar.
- Data tables with search, filters and status badges.
- Forms built with react-hook-form and the shared Zod schemas, with inline errors (see [errors-and-validation.md](errors-and-validation.md#rendering-validation-errors-on-the-client)).
- A confirm dialog before every delete.
- Toasts for save, publish and delete.
- A warning when leaving a page with unsaved changes.

## TBD

- An audit log of admin actions.
- Autosaving drafts.
- Scheduled publishing.
- More dashboard metrics, such as page views.
