# Admin media library (Cloudinary API + admin UI)

## Context
The admin shell has a "Coming soon" Media page, and the `Media` table exists, but nothing can upload yet. Later branches (post editor, profile photo, projects) all need to pick images. This adds the signed Cloudinary upload flow from docs/database.md#image-uploads-cloudinary, the five `/admin/media` routes, the Media library page, and a reusable `MediaPicker` dialog. Decided with the user: use the official **`cloudinary` SDK** (v2) on the server.

## Goal
The owner uploads images straight to Cloudinary (signed, with progress), edits their alt text, sees where each is used and deletes unused ones. The server verifies each asset with the Admin API before saving it and never exposes the API secret.

## Docs referenced
- docs/database.md: the `Media` model (`cloudinaryPublicId` unique, `secureUrl`, `width`, `height`, `format`, `bytes`, `altText` NOT NULL); CHECKs: `format IN (jpg,png,webp,avif)`, dimensions and bytes > 0. Delete rules: owner photo, post cover and project image are `SET NULL`; post block is `RESTRICT`. Upload flow: sign → direct upload → `POST /admin/media` checked with the Admin API; Cloudinary delete only after the DB delete succeeds.
- docs/api.md: the Media routes and their request/response examples, `MEDIA_NOT_FOUND` 404, `MEDIA_IN_USE` 409, the pagination `meta { page, limit, total }`, and the `{ success, data }` envelope.
- docs/admin.md (Media library): grid, signed-upload dropzone with progress, details with editable alt text and "where it is used", empty state "Upload your first image", type/size rejected before upload, a per-tile error with retry, a delete dialog naming the posts on 409. **Its TBD "where it is used" gets resolved here.**
- docs/auth.md: every route uses `requireAdmin`; state-changing ones also use `requireCsrf`.
- docs/security.md: the Cloudinary env vars (currently "Not yet"); the secret is server-only; CSP must allow `res.cloudinary.com` / `api.cloudinary.com` (policy still TBD).
- docs/errors-and-validation.md: Zod at the route boundary with shared schemas, `AppError`, and inline field errors.
- docs/ui.md + vercel-react-best-practices: tokens and components, confirm dialog over `bg-scrim`, toasts TBD; the admin code stays in the lazy chunk.
- docs/architecture.md, docs/coding-standards.md: routes → controllers → services; client admin code in `client/src/admin/`; TanStack Query.

## Database
**None.** The existing schema covers it (an empty alt text is stored as `''`).

## Shared
| File | What |
| ---- | ---- |
| shared/src/validators/media.ts (Create) | `listMediaQuerySchema` (page ≥ 1, default 1; limit 1–100, default 24). `mediaIdParamsSchema` (positive int). `createMediaBodySchema` (`publicId` trimmed, 1–255; `altText` trimmed, max 300, default `''`). `updateMediaBodySchema` (`altText` trimmed, max 300). `MEDIA_ALLOWED_FORMATS = ['jpg','png','webp','avif']`, `MEDIA_MAX_BYTES = 5 * 1024 * 1024`. |
| shared/src/media.ts (Create) | Types: `MediaSignature { signature, timestamp, folder, apiKey, cloudName, allowedFormats }`. `MediaItem { id, cloudinaryPublicId, secureUrl, width, height, format, bytes, altText, createdAt }`. `MediaUsage { ownerPhoto: boolean; postCovers: {id,title}[]; projects: {id,name}[]; postBlocks: {postId,title}[] }`. `MediaLibraryItem = MediaItem & { usedIn: MediaUsage }`. |
| shared/src/index.ts (Change) | Export both. |

## Server
| File | Create / Change | What |
| ---- | --------------- | ---- |
| server/package.json | Change | Add `cloudinary` ^2.12.0. |
| server/src/config/env.ts + server/.env.example | Change | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (required, min 1, placeholders rejected), `CLOUDINARY_ROOT_FOLDER` (default `portfolio`, `^[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*$`, no leading or trailing slash). test/load-test-env.ts gets fake test values. |
| server/src/lib/cloudinary.ts | Create | Configures the SDK once (`secure: true`). `signUpload()` uses `cloudinary.utils.api_sign_request({ timestamp, folder, allowed_formats }, secret)` and returns `MediaSignature`, with `folder` = the root folder. `getAsset(publicId)` calls `cloudinary.api.resource(publicId)` and maps "not found" to `null`. `destroyAsset(publicId)` calls `cloudinary.uploader.destroy(publicId, { invalidate: true })`. |
| server/src/services/media.ts | Create | **create:** `publicId` must start with `<root>/`, else 400 (so assets outside the folder, e.g. `JEWELT/…`, can't be claimed). `getAsset` returns null → 404 `MEDIA_NOT_FOUND`. `resource_type` must be `image`, `format` must be allowed (`jpeg` → `jpg`), and `bytes` ≤ 5 MB; otherwise it **destroys the stray asset** and returns 400 `VALIDATION_ERROR` with the reason. It then creates the row from Cloudinary's values (`secure_url`, width, height, format, bytes); a duplicate `publicId` (P2002) → 409 `MEDIA_EXISTS`. **list:** `findMany` ordered `createdAt desc, id desc` + `count`, run in parallel, with the usage relations selected (`ownerPhotos {id}`, `postCovers {id,title}`, `projectImages {id,name}`, `postBlocks {post {id,title}}` deduplicated by post). **update:** alt text; a missing row → 404. **remove:** a transaction checks the `postBlock` count (>0 → 409 `MEDIA_IN_USE` with `details` naming the posts), then deletes the row. Afterwards `destroyAsset`; on failure it logs `{ mediaId, publicId }` and continues. P2003 is also mapped to 409 as a safety net. |
| server/src/controllers/media.ts | Create | `postSign`, `getMediaList` (returns `data` + `meta`), `postMedia` (201), `patchMedia`, `deleteMedia` (200 `{ deleted: true }`). |
| server/src/routes/admin/media.ts | Create (with Edit/Write, so the hook fires) | `router.use(requireAdmin)`. `POST /sign` (requireCsrf); `GET /` (validate query); `POST /` (requireCsrf, validate body); `PATCH /:id`, `DELETE /:id` (requireCsrf, validate params and body). |
| server/src/routes/admin/index.ts | Change (Edit) | `adminRouter.use('/media', mediaRouter)`. |
| server/src/lib/app-error.ts | Change if needed | A helper for the `MEDIA_IN_USE` / `MEDIA_NOT_FOUND` / `MEDIA_EXISTS` codes (the existing `AppError` pattern). |

## Client (all in the lazy admin chunk)
| File | Create / Change | What |
| ---- | --------------- | ---- |
| client/src/components/ui/dialog.tsx | Create | shadcn Dialog (base-ui, `npx shadcn add dialog`); overlay on `bg-scrim`. Imported only by admin code, so it isn't in the public bundle. |
| client/src/admin/lib/cloudinary-upload.ts | Create | `uploadToCloudinary(file, signature, onProgress, signal)` uses an **XHR** (fetch has no upload progress) to `https://api.cloudinary.com/v1_1/<cloudName>/image/upload`, with FormData `file, api_key, timestamp, signature, folder, allowed_formats`, and no cookies. Returns `public_id`. `checkFile(file)`: the type must be image/jpeg, png, webp or avif, and size ≤ 5 MB, with a readable message otherwise. |
| client/src/admin/hooks/use-media.ts | Create | `useMediaLibrary()` (`useInfiniteQuery`, key `['admin','media']`, 24 per page, "Load more"). `useUploadMedia()` (check → sign → upload with progress → `POST /admin/media`, then invalidate). `useUpdateAltText()`, `useDeleteMedia()` (invalidate on success). All go through `adminRequest`. |
| client/src/admin/components/media/upload-dropzone.tsx | Create | A drag-and-drop area plus a file button (multiple files, keyboard accessible). Each file gets an upload tile with a progress bar, a per-file error, and retry or remove. |
| client/src/admin/components/media/media-grid.tsx | Create | Thumbnails (Cloudinary `c_fill,w_300,h_300` via `lib/images.ts`, lazy-loaded) as buttons; a "Used" badge; a selected state. |
| client/src/admin/components/media/media-details.tsx | Create | Large preview, size, dimensions and format; an alt-text form (saves on submit, inline errors); the "Used in" list (Profile photo / Cover of "…" / Project "…" / Image in "…"); a Delete button. |
| client/src/admin/components/confirm-dialog.tsx | Create | A reusable confirm dialog (title, body, destructive confirm with a pending state, error slot). For deletes it warns which references will be cleared; on 409 it shows "This image is used in: Post A, Post B. Remove it from those posts first." |
| client/src/admin/components/media/media-picker.tsx | Create | **The reusable `MediaPicker`** `{ open, onOpenChange, onSelect(item: MediaItem) }`: a dialog with the grid + dropzone (a new upload is selected automatically) and a "Use image" button. Not used by any page yet. |
| client/src/admin/pages/media-page.tsx | Create | Header "Media"; dropzone; grid + details panel (a side panel on `lg`, a dialog below it); states: skeleton grid, ErrorState with retry, empty "Upload your first image". |
| client/src/admin/admin-app.tsx | Change | The `media` route renders `MediaPage` instead of the placeholder. |

## Docs to update
api.md (sign response adds `allowedFormats`; list item shape with `usedIn`; `MEDIA_EXISTS` 409; delete response), admin.md (the "where it is used" TBD resolved; built files; MediaPicker), database.md (the root-folder rule; non-images and oversized files destroyed), security.md (env table → Yes; `CLOUDINARY_ROOT_FOLDER` row), architecture.md (`components/ui/dialog`, `admin/components/media`).

## Open questions
- **Deleting an image used as an owner photo, cover or project image** isn't blocked: per database.md those are `SET NULL`. The confirm dialog names them ("This will remove it from: …") before deleting. Only post blocks give 409.
- **Size limit before upload:** a signed upload can't cap the file size, so the client checks first and the server re-checks and destroys anything too large.
- **CSP:** the client host's policy must allow `connect-src https://api.cloudinary.com` and `img-src https://res.cloudinary.com`. This is a host config; the policy stays TBD in security.md.
- **Toasts** are TBD in ui.md, so success and errors are shown inline (tile and panel messages).
- **Files that are never registered** (an upload succeeds but the tab closes before `POST /admin/media`) stay in Cloudinary. A cleanup is out of scope.

## QA Scenarios
1. **Happy path:** open `<admin>/media` → empty state → drop a 1 MB PNG → progress to 100% → tile appears; `GET /admin/media` returns it with `usedIn` empty; set alt text "Desk" → saved; delete → confirm → gone from the grid, the DB and Cloudinary.
2. **Auth boundary:** without cookies, `POST /api/v1/admin/media/sign` → 401; with a session but no `X-CSRF-Token` → 403 `CSRF_INVALID`; expired access token in the UI → refresh + retry works; a failed refresh → password page.
3. **Validation:** a 6 MB JPG or a GIF is rejected before upload ("Images must be JPG, PNG, WebP or AVIF, up to 5 MB"). `POST /admin/media { publicId: "JEWELT/x" }` → 400. `{ publicId: "portfolio/missing" }` → 404 `MEDIA_NOT_FOUND`. `altText` of 301 chars → 400 inline. `PATCH /admin/media/abc` → 400.
4. **In use:** an image used in a post block → `DELETE` → 409 `MEDIA_IN_USE`; the dialog names the post; the row and the Cloudinary asset are kept. An image that is only a post cover → deleted, and the cover becomes null.
5. **Edge cases:** posting the same `publicId` twice → 409 `MEDIA_EXISTS`. A Cloudinary destroy failure on delete → 200, the row is gone, the server log shows the publicId. Three files dropped at once each show their own progress. "Load more" after 24 items.
6. **Secrets:** no response (sign included) contains `CLOUDINARY_API_SECRET` (grep the responses); the client bundle contains no Cloudinary secret.

## Verification
`npm run typecheck`, `npm run lint`, `npm test -w server` and `npm test -w client` (existing suites with the new env vars), `npm run build -w client` (the dialog and media code only in `admin-app-*.js`). Then walk QA 1–4 against your real `portfolio` folder with both dev servers running.
