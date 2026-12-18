# Admin category management (API + admin UI)

## Context
Categories exist (public `GET /api/v1/categories`, the seed creates 5), but the owner can't create, rename or delete them, and the admin "Categories" page is a placeholder. The post editor (a later branch) needs this. Decided with the user: the delete conflict code is **`CATEGORY_IN_USE`** (docs say `CATEGORY_HAS_POSTS`; the docs will be updated), and duplicate names are checked **ignoring case, in the database** (a new unique index on `(lower(name), section)`).

## Goal
In `<admin>/categories` the owner sees Blog and Journal categories in two tabs with their post counts (drafts included), adds, renames and deletes them, and gets a top-right message after every change, plus clear messages for both conflicts.

## Docs referenced
- docs/database.md: `Category { name, section }`. Unique `(id, section)` is the target of the composite FK `post (category_id, post_type) → category (id, section)` (`ON UPDATE RESTRICT`), so **the section can never change**. Unique `(name, section)`. Category → Post is `RESTRICT`. Hand-written SQL goes in migrations.
- docs/api.md: admin Categories routes, `CATEGORY_NOT_FOUND` 404, the delete 409 (renamed here), `VALIDATION_ERROR`, the envelope. The public `?category=` filter matches names case-insensitively, which is why duplicates must ignore case.
- docs/admin.md (Categories): grouped by section with post counts; add, rename, delete; inline 409 for a used name; delete dialog explains posts must be moved first and shows how many.
- docs/auth.md: `requireAdmin` on every route, `requireCsrf` on POST/PATCH/DELETE.
- docs/errors-and-validation.md: shared Zod schemas, `AppError`, inline field errors from `details`.
- docs/ui.md: shadcn Tabs/Table/Dialog restyled by tokens; Sonner toasts at the top right (`toast.success`), the confirm dialog over `bg-scrim`.
- docs/database-setup.md: hand-written SQL migrations (`--create-only`, then add SQL).
- docs/architecture.md, docs/coding-standards.md: routes → controllers → services; admin client in `client/src/admin/`; TanStack Query; reuse `adminRequest`, `ConfirmDialog`, `mediaErrorMessage`-style helpers.

## Database
| File | What |
| ---- | ---- |
| server/prisma/migrations/<ts>_category_name_case_insensitive/migration.sql (Create, hand-written) | `CREATE UNIQUE INDEX category_name_ci_section_key ON category (lower(name), section);`. Prisma can't express an expression index, so it lives only in SQL (like the CHECKs). The existing `(name, section)` unique stays (it's in the schema). If dev data already has a case-only duplicate, the migration fails and names it. |

## Shared
| File | What |
| ---- | ---- |
| shared/src/validators/categories.ts (Change) | Reuse `sectionSchema` (BLOG/JOURNAL). `categoryNameSchema`: trimmed, inner whitespace collapsed, 1–40 chars, "Name is required" / "Name must be at most 40 characters". `createCategoryBodySchema { name, section }`. `updateCategoryBodySchema = z.strictObject({ name })`, so sending `section` gives 400 "Section can't be changed". `categoryIdParamsSchema`. `listCategoriesQuerySchema` is reused for the admin `?section=`. |
| shared/src/posts.ts (Change) | `AdminCategory { id, name, section, postCount }` (all posts, drafts included). The public `CategoryWithCount` is unchanged. |

## Server
| File | Create / Change | What |
| ---- | --------------- | ---- |
| server/src/services/admin-categories.ts | Create | `listAdminCategories({ section })`: `_count.posts` with no status filter, ordered `section, name`. `createCategory`. `renameCategory(id, name)`: `update` by id; P2025 → 404 `CATEGORY_NOT_FOUND`. `deleteCategory(id)`: a transaction counts posts, and > 0 → **409 `CATEGORY_IN_USE`** "This category still has N posts. Move or delete them first." with the count; then delete. P2003 (a post added in between) → the same 409. A shared helper maps **P2002 → 409 `CATEGORY_EXISTS`** "A {Blog/Journal} category with that name already exists" (covers both the exact and the lower() index). |
| server/src/controllers/admin-categories.ts | Create | `getCategories`, `postCategory` (201), `patchCategory`, `deleteCategory` (200 `{ deleted: true }`). |
| server/src/routes/admin/categories.ts | Create (Write, so the hook fires) | `router.use(requireAdmin)`; `GET /` (validate query); `POST /`, `PATCH /:id`, `DELETE /:id` with `requireCsrf` + validate. |
| server/src/routes/admin/index.ts | Change (Edit) | Mount `/categories`. |

Inline field errors: `CATEGORY_EXISTS` is returned with `details: [{ path: ['name'], message }]` so the form can show it under the field. `AppError` gets an optional `details` (the error handler already sends `details` for `ValidationError`; this extends it to any `AppError`).

## Client (admin chunk)
| File | Create / Change | What |
| ---- | --------------- | ---- |
| client/src/components/ui/tabs.tsx, table.tsx | Create | shadcn (base-ui) via CLI, declining overwrites; token restyle. Admin-only imports. |
| client/src/admin/hooks/use-categories.ts | Create | `useAdminCategories(section)` (key `['admin','categories',section]`). `useCreateCategory`, `useRenameCategory`, `useDeleteCategory`, all invalidating `['admin','categories']`. `categoryErrorMessage(error)` (4xx message, `details[0]` for 400, otherwise generic). |
| client/src/admin/components/categories/category-form-dialog.tsx | Create | One dialog for **Add** (the section is fixed by the current tab) and **Rename** (the current name prefilled; the section is shown read-only with "Can't be changed: posts must match their category's section"). `Input` with a client-side check using the shared schema; server 400 or `CATEGORY_EXISTS` shown under the field; submit button with a pending state. |
| client/src/admin/components/categories/categories-table.tsx | Create | Table: Name, Posts (count, "0" muted), and row actions (Rename, Delete as icon buttons with `aria-label`s). Delete opens `ConfirmDialog`: with posts > 0 it explains "N posts use this category. Move them to another category or delete them first." and the confirm is disabled. The server's 409 `CATEGORY_IN_USE` is shown in the dialog if counts were stale. |
| client/src/admin/pages/categories-page.tsx | Create | `<title>Categories · Admin</title>`, h1, Tabs Blog / Journal (the tab kept in `?section=journal` via `useSearchParams`), an "Add category" button, the table. States: skeleton rows, ErrorState + retry, empty "No categories yet" + add button. |
| client/src/admin/admin-app.tsx | Change | The `categories` route renders `CategoriesPage` (removed from the placeholders). |

**Top-right messages (Sonner, already mounted):** after every create, rename and delete: `toast.success` ("Category added", "Category renamed", "Category deleted", with the name as description); on failure `toast.error` with the same clear message that is also shown inline (`CATEGORY_EXISTS` under the name field; `CATEGORY_IN_USE` in the dialog). The list load (GET) shows inline loading and error states rather than a toast on every page visit.

## Docs to update
api.md (error table: `CATEGORY_HAS_POSTS` → `CATEGORY_IN_USE`, add `CATEGORY_EXISTS`; the Categories routes with `?section=`, counts incl. drafts, rename-only PATCH, examples), admin.md (Categories built; codes), database.md (the case-insensitive unique index; the section is immutable), ui.md (Tabs/Table built; error toasts too).

## Open questions
- **Toasts for GET:** "after every API call" is read as every *change* (create/rename/delete, success and failure). Toasting on each list load would fire on every tab switch; tell me if you want that too.
- **Name rules:** 1–40 characters, trimmed, inner spaces collapsed. 40 is a guess that fits the filter pills.
- **Rename changes public URLs:** `/blog?category=Old` links stop matching after a rename (categories have no slug). This is acceptable for now; noted in the docs.

## QA Scenarios
1. **Happy path:** `<admin>/categories` → Blog tab lists the seed categories with counts (incl. drafts) → Add "Design" → toast "Category added", row appears → Rename to "Product design" → toast → Delete an empty one → confirm → toast "Category deleted", row gone; Journal tab works the same; reload keeps the tab (`?section=journal`).
2. **Auth:** `GET /api/v1/admin/categories` without cookies → 401; `POST` without `X-CSRF-Token` → 403 `CSRF_INVALID`; the public `/api/v1/categories` still counts published posts only.
3. **Validation:** empty name → "Name is required" inline, no request; 41 chars → 400 inline; `PATCH { name, section: "JOURNAL" }` → 400; `section: "NEWS"` → 400; `PATCH /admin/categories/999` → 404 `CATEGORY_NOT_FOUND`.
4. **Duplicates:** add "travel" in Journal when "Travel" exists → 409 `CATEGORY_EXISTS`, the message under the field + an error toast; the same name in Blog → allowed (sections are separate).
5. **In use:** delete a category with 2 posts (one a draft) → the dialog says 2 posts, confirm disabled; forcing `DELETE` via the API → 409 `CATEGORY_IN_USE`, nothing deleted.
6. **Race:** two tabs: tab A deletes "X" while tab B renames it → B gets 404 → error toast, the list refreshes.

## Verification
`prisma migrate deploy` (dev) + `migrate diff` showing only the expected hand-written index, `npm run typecheck`, `npm run lint`, `npm test -w server` and `-w client` (existing suites), `npm run build -w client` (tabs/table only in the admin chunk). Then walk QA 1–5 in the browser.
