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
| **API** | `GET /admin/stats` (counts and recently edited posts in one call) |
| **Shows** | Quick actions (New blog post, New journal entry, Upload image), stat cards for published blog posts, published journal entries, drafts, active subscribers and new subscribers in the last 30 days, then the 5 most recently edited posts linking to the editor. |
| **Empty state** | No posts yet: zero counts and a "Write your first post" button. |
| **Error states** | Stats fail to load: one error with a retry button in place of the cards and recent posts; the quick actions above still work. |
| **Built** | `client/src/admin/pages/dashboard-page.tsx` with `hooks/use-admin-stats.ts` (key `['admin', 'stats']`). Stat cards are `BentoCard`s in an auto-fit grid (blue, sky, steel, white, wash); Drafts links to `posts?status=draft` and Active subscribers to `subscribers?active=true`. Recently edited is a white `BentoCard` with "All posts" as its action; each row shows the title (to `posts/:id`), type, a Draft / Published badge and the edit date. Loading shows skeleton cards of the same size. Post writes (`use-admin-posts.ts`) and subscriber changes (`use-admin-subscribers.ts`) invalidate the stats, so the numbers are current on return. "New journal entry" opens `posts/new?type=journal`; "Upload image" opens the media library. |
| **TBD** | More metrics, such as page views. |

### Posts list

| | |
| --- | --- |
| **Route** | `<admin>/posts` |
| **API** | `GET /admin/posts` (filters: `status`, `type`, `categoryId`, `q` title search; paginated), `GET /admin/categories`, `PATCH /admin/posts/:id` (publish / unpublish), `DELETE /admin/posts/:id` |
| **Shows** | A table of blog posts and journal entries with title (and slug), type, category, status badge (Draft / Published), published date, featured and row actions (edit, publish / unpublish, delete with confirmation). Preview lives in the editor. |
| **Empty state** | No posts: "No posts yet" and a "New post" button. Filters match nothing: "No posts match these filters" and a clear-filters link. |
| **Error states** | List fails to load: inline error with retry. Delete fails: error toast; the row stays. Publish fails (for example a draft without a category match): error toast with the server's message. |
| **Built** | `client/src/admin/pages/posts-page.tsx`: status pills (All / Drafts / Published), type pills, a category select (enabled once a type is picked, only that type's categories), and a title search debounced by 300 ms. All filters live in the URL (`?status=draft&type=journal&category=3&q=kyoto&page=2`); any change returns to page 1. Table: `components/posts/posts-table.tsx`; each publish, unpublish and delete shows a top-right toast. Hooks: `hooks/use-admin-posts.ts`. |

### Post editor

| | |
| --- | --- |
| **Route** | `<admin>/posts/new`, `<admin>/posts/:id` |
| **API** | `GET /admin/posts/:id`, `POST /admin/posts`, `PATCH /admin/posts/:id`, `PUT /admin/posts/:id/blocks`, `DELETE /admin/posts/:id`, `GET /admin/categories`, `GET /admin/media` (picker), media upload endpoints |
| **Fields** | Type (blog / journal), title, slug, excerpt, category, read time, cover image, location (journal only), featured flag (blog only), status. |
| **Body** | Blocks (paragraph, heading, code, quote, Markdown, image) that can be added, reordered by drag and drop and removed, or imported from a `.md` file. Image blocks pick from the media library or upload a new image, and can have a caption. A post always keeps at least one block: the last one can't be removed. |
| **Actions** | Save as draft, Publish / Unpublish (publishing sets the published date), Preview, Delete. |
| **Preview** | Renders the post with the same components as the public post page, so it looks exactly as it will when published. Works for drafts. |
| **Empty state** | New post: empty form with one empty paragraph block. |
| **Error states** | Validation (`400`): inline errors on each field. Slug taken (`409 SLUG_TAKEN`): error on the slug field. Post not found (`404`): "This post doesn't exist" with a link back to the list. Save fails: error toast; the form keeps the owner's changes. |
| **Built** | `client/src/admin/pages/post-editor-page.tsx` with react-hook-form, `zodResolver(createPostBodySchema)` (the same schema as `POST /admin/posts`) and `FormProvider`. Main column: `components/posts/post-fields.tsx` (`PostMainFields`: title, slug, excerpt with a counter) and `components/posts/block-editor.tsx`. Side panel: `PostSideFields` (type toggle, category select filtered by type, read time, location for journal or the featured checkbox for blog, cover through `MediaPicker`). Preview: `components/posts/post-preview-dialog.tsx`. Leaving guard: `hooks/use-unsaved-changes.ts`. Form ↔ API mapping: `lib/post-form.ts`. |
| **TBD** | Autosaving drafts; scheduled publishing; editing the published date by hand. |

Saving a post with new fields and blocks writes both in one transaction (see [database.md](database.md#transactions)): the editor sends the fields and the whole block list in one `POST` or `PATCH`.

Editor behaviour:

- **Starting type:** a new post is a Blog draft, or a Journal draft when opened as `<admin>/posts/new?type=journal` (the dashboard's "New journal entry").
- **Slug:** on a new post it follows the title (`slugify` from `shared/src/validators/admin-posts.ts`: accents dropped, lowercase, dashes) until the owner edits the slug; "Make it from the title" turns that back on. A saved post's slug never changes by itself, so existing links keep working. `409 SLUG_TAKEN` appears under the slug field.
- **Type change:** clears the category (categories belong to one section), and clears the location (to Blog) or the featured flag (to Journal).
- **Actions:** a draft shows **Save draft** and **Publish**; a published post shows **Save changes** and **Unpublish**. Publish and Unpublish also save the form's current changes, in the same request. On a new post, Publish first creates the draft (`POST`) and then publishes it (`PATCH`); if only the second step fails, the post stays as a saved draft and a toast says so. After the first save the URL becomes `<admin>/posts/:id`.
- **Unpublish** clears the published date (see [api.md](api.md#posts)); publishing again sets today's date.
- **Paragraphs are rich text** (`components/posts/rich-paragraph-editor.tsx`, Tiptap, lazy-loaded so the posts list doesn't download it): a toolbar with Bold (Ctrl+B), Italic (Ctrl+I), Inline code (Ctrl+E) and Link / Remove link (an inline address field; only `https://`, `http://` or `mailto:` addresses; with nothing selected, the address is inserted as the link text). Pasted or typed URLs become links automatically. Enter doesn't split a paragraph: add another Paragraph block instead. Headings, code, quotes and captions stay plain text. Errors inside the rich text (for example a refused link) show under the editor.
- **Blocks:** add a paragraph, heading, code, quote, Markdown or image block (Image opens the `MediaPicker` first, so an image block always has an image), edit in place (textareas grow with their text; code and Markdown are monospace), reorder by dragging the handle, by keyboard (focus the handle, Space, arrow keys, Space; `@dnd-kit`), or with the up / down buttons, and remove (disabled on the last block).
- **Markdown blocks** (`MD`) hold Markdown source in a plain monospace textarea, for what the other blocks can't express: lists, tables, sub-headings. They render formatted on the public page and in Preview (see [security.md](security.md#escaping-user-generated-content) for what is never rendered: raw HTML, unsafe links, images).
- **Import .md:** the **Import .md** button in the Add bar reads a local `.md` / `.markdown` file (≤ 1 MB) in the browser and turns it into blocks, **appended** after the existing ones; post fields (title, slug, excerpt…) aren't touched, and a leading YAML front matter is ignored. A new post's single empty paragraph is replaced instead of kept. Mapping (`lib/markdown-import.ts`, loaded only when a file is chosen): `#` and `##` → Heading; paragraph → Paragraph with bold, italic, inline code and http(s) / mailto links kept (other links keep their text only; strikethrough keeps its text); code fence → Code; a quote of plain paragraphs → Quote; lists, tables, `###` and deeper headings, and quotes holding lists or code → Markdown blocks with their exact source; horizontal rules and raw HTML are dropped. **Images are skipped** (Image blocks need a media library image) and listed in a dismissible notice under the Add bar. If the result would pass 200 blocks, nothing is imported and a toast says why. Nothing is saved until Save; over-long blocks get the usual inline error then.
- **Preview:** a full-screen dialog rendering a snapshot of the form, unsaved changes included, with the public `PostHeader`, `PostCover` and `BlockRenderer`. A draft shows today's date.
- **Errors:** client-side validation runs on submit (then on every change); server `details` (`400`, `409`) are put on their fields with `setError`, including `blocks.N.content` and `blocks.N.mediaId`. Every save shows a toast.
- **Leaving with unsaved changes:** an in-app link opens "Leave without saving?" (React Router `useBlocker`); reloading or closing the tab gets the browser's own prompt (`beforeunload`).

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
| **Built** | `client/src/admin/pages/profile-page.tsx`: a jump list of sections, `components/profile/profile-form.tsx` (react-hook-form + `zodResolver(profileFieldsSchema)`; photo through `MediaPicker` with Change / Remove; **Save profile** sends only the changed fields; **Discard changes**; leave guard via `hooks/use-unsaved-changes.ts`), then one `components/profile/list-section.tsx` per list. A section lists its items (icon on its tone, colour swatch or image, then text) with Edit and Delete (`ConfirmDialog`), and a drag handle (`@dnd-kit`; keyboard: focus the handle, Space, arrow keys, Space) except on Experience. Reordering is optimistic and rolls back on failure. Add / Edit open `components/profile/item-dialog.tsx`, one dialog for every list that renders the list's fields (`components/profile/list-fields.tsx`, with `icon-picker.tsx` offering only `ICON_NAMES` and `tone-picker.tsx`) and validates with the list's shared schema; server `details` land on their fields. What differs per list is in `lib/profile-lists.ts` (`PROFILE_LIST_UI`). Hooks: `hooks/use-admin-profile.ts`; every change also refreshes the public `['profile']` query. List items save immediately; only the profile fields have a Save button. |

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
| **API** | `GET /admin/subscribers` (search, filters, pagination, counts), `PATCH /admin/subscribers/:id`, `GET /admin/subscribers/export` |
| **Shows** | "N active of M subscribers", a table with email, sign-up source, sign-up date and an Active / Inactive badge. Deactivate or reactivate a subscriber; export the list as CSV. |
| **Empty state** | No subscribers: "No subscribers yet". Search matches nothing: "No subscribers match". |
| **Error states** | List fails: inline error with retry. Export fails: error toast. |
| **Built** | `client/src/admin/pages/subscribers-page.tsx` with `components/subscribers/subscribers-table.tsx` and `hooks/use-admin-subscribers.ts`. Filters live in the URL (`?q=&active=true&source=blog&page=2`): a debounced email search, All / Active / Inactive, a source filter, Clear filters. Deactivate / Reactivate act at once with a toast (no confirm: it's reversible, nothing is deleted). **Export CSV** downloads every subscriber matching the current search and filters, across all pages; when filtered it says how many ("Export 37 subscribers"), and it's disabled when nothing matches. The download goes through `adminDownload` (`lib/admin-api.ts`), so an expired access token is refreshed first. |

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
