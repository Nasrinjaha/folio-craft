# Admin profile management

## Context
The admin's **Profile** page is still a placeholder (`client/src/admin/admin-app.tsx` `SECTIONS`), so the owner can only change profile content through the seed. `docs/api.md` and `docs/admin.md` already specify the routes and the page. This builds them: profile fields plus seven lists, with one reusable list pattern on the server and the client instead of seven copies.

## Goal
The owner can edit their profile (including the photo) and add, edit, delete and reorder social links, facts, story paragraphs, skills, projects and services. Experiences can be added, edited and deleted, and are always sorted automatically. Changes show on the public site.

## Docs referenced
- docs/architecture.md: routes → controllers → services; admin client code in `client/src/admin/{pages,components,hooks,lib}`.
- docs/database.md: profile tables, `sortOrder` vs `position` (story), experience CHECKs (`experience_years_order`, `experience_current_iff_no_end`), unique `skill.name`, unique `(owner_id, position)` on story paragraphs, `photo_media_id` and `project.image_media_id` `ON DELETE SET NULL`.
- docs/api.md: `GET`/`PATCH /admin/profile`, the profile-lists table, `PUT /order`, which is **not** offered for `experiences` (the user confirmed keeping auto-sort), `409 CONFLICT` for a duplicate skill name, `404 RECORD_NOT_FOUND`.
- docs/auth.md: `requireAdmin` sets `req.owner.id`; `requireCsrf` on writes. Login is password-only, so editing the email is safe.
- docs/errors-and-validation.md: shared Zod schemas, `validate()`, `ValidationError` with `details` paths, inline field errors via `setError`.
- docs/security.md: stored links must be `http:`/`https:` (résumé, project URL); never return login fields.
- docs/admin.md#profile: page contents, icon + tone pickers, empty states.
- docs/ui.md: stored icon names (the admin picker offers only `ICON_NAMES`), component specs.
- docs/coding-standards.md and the React skill: TanStack Query keys, no `any`, Promise.all where independent.

## Database
None. All columns, CHECKs and indexes exist. Story reorder works around the unique `(owner_id, position)` and the `position >= 0` CHECK by writing positions in two passes inside the transaction: first shift them to `max + 1 + i`, then set `0..n-1`.

## Shared
| File | Create / Change | What |
| ---- | --------------- | ---- |
| `shared/src/icons.ts` | Create | `ICON_NAMES` (the 34 names) and `IconName`, moved from `client/src/lib/icon-registry.ts`, so the server can validate icons. The client registry imports the names and is typed `Record<IconName, LucideIcon>`. |
| `shared/src/admin-profile.ts` | Create | `AdminProfile` (the profile fields + `id`, `photo: AdminMediaRef \| null`, no login fields); `AdminSocialLink`, `AdminProfileFact`, `AdminStoryParagraph`, `AdminSkill`, `AdminProject` (`imageMediaId`, `image: AdminMediaRef \| null`), `AdminExperience`, `AdminService`; `ProfileListName` (the 7 URL names); `ProfileListItems` mapping a name to its item type. |
| `shared/src/validators/admin-profile.ts` | Create | `updateProfileBodySchema` (every field optional; "Nothing to update" if empty; `email` via `z.email()`; `resumeUrl` http(s) or null; `photoMediaId` positive int or null). One create schema per list, with update = `.partial()` + "Nothing to update". Icons are `z.enum(ICON_NAMES)`, tones `BLUE\|SKY\|STEEL`, platform `linkedin\|github\|mail\|at-sign`, project `color` `#RRGGBB`, project `url` http(s) or null, `imageMediaId` optional/nullable. Experience: `startYear` 1950 to next year, `endYear` nullable, plus an exported `checkExperienceYears(value, ctx)` (endYear null ⇔ isCurrent; startYear ≤ endYear), used by the create schema and again by the server on the merged row for PATCH. `reorderBodySchema` `{ ids }`: 1–200 positive ints, no duplicates. `profileItemIdParamsSchema`. Length limits: name/role/organization 80, initials 1–4, tagline 160, intro 600, quote 300, latestTrip 120, fact label 40, value 80, skill name 40, service label 60, projectType 60, handleOrUrl 200, story paragraph 2 000, description 600, URLs 2 000. |
| `shared/src/index.ts` | Change | Export the above. |

## Server
**Reusable pattern.** One `ProfileListConfig` per list describes everything that differs between lists. One router factory and one generic service read that config, so the route and service logic is written once.

| File | Create / Change | What |
| ---- | --------------- | ---- |
| `server/src/services/admin-profile.ts` | Create | `getAdminProfile(ownerId)` and `updateAdminProfile(ownerId, input)` through an explicit select (never `passwordHash`, `failedLoginCount` or `lockedUntil`). A missing `photoMediaId` → `400` on `photoMediaId` "That image no longer exists" (same check as `services/admin-posts.ts`). |
| `server/src/services/profile-lists/config.ts` | Create | `ProfileListConfig<Item>`: the `path`, a typed `store` adapter over its Prisma delegate (`findMany`, `findFirst`, `create`, `update`, `delete`, `updateOrder`), `orderField: 'sortOrder' \| 'position' \| null`, `createSchema`/`updateSchema`, the select + `toItem` mapper, and optional hooks: `checkMedia` (projects' `imageMediaId`), `validateMerged` (experiences run `checkExperienceYears` on current + patch), `uniqueField` (skills: `name` → `409 CONFLICT` with `details` on `name`). |
| `server/src/services/profile-lists/lists.ts` | Create | The 7 configs. Experience has `orderField: null` and the public order (`isCurrent desc, startYear desc, id`); the others use `sortOrder`, and story uses `position`. Selects reuse `mediaImageSelect` (`services/media-select.ts`) plus the media `id` for project images. |
| `server/src/services/profile-lists/service.ts` | Create | Generic `listItems`, `createItem` (appends: `max(order) + 1`), `updateItem` and `deleteItem` (each first `findFirst({ id, ownerId })` → `404 RECORD_NOT_FOUND`, so owners are always scoped), and `reorderItems` (one `prisma.$transaction`: `ids` must equal the owner's current set exactly, otherwise `409 CONFLICT` "The list changed. Reload and try again."; two-pass write; returns the list in its new order). |
| `server/src/controllers/admin-profile.ts` | Create | Profile `GET`/`PATCH`, plus `listControllers(config)` returning the 5 handlers (`201` on create, `{ deleted: true }` on delete). |
| `server/src/routes/admin/profile.ts` | Create | `adminProfileRouter` (`/profile`), and `profileListRouter(config)`: `requireAdmin` on all; `requireCsrf` + `validate` on writes; `PUT /order` registered **before** `/:id`, and only when `orderField !== null`. |
| `server/src/routes/admin/index.ts` | Change | Mount `/profile` and, looping over the configs, `/<list>` for each of the 7. |

## Client
| File | Create / Change | What |
| ---- | --------------- | ---- |
| `client/src/lib/icon-registry.ts` | Change | Use `ICON_NAMES`/`IconName` from shared. |
| `client/src/admin/hooks/use-admin-profile.ts` | Create | `useAdminProfile`, `useUpdateProfile`; generic `useProfileList(name)`, `useCreateListItem`, `useUpdateListItem`, `useDeleteListItem` and `useReorderList` (optimistic: reorders the cache at once, rolls back + toast on error). Keys `['admin', 'profile']` and `['admin', 'profile-list', name]`; every success also invalidates the public `['profile']`. Toasts and error messages follow `use-categories.ts`. |
| `client/src/admin/lib/profile-lists.ts` | Create | The client side of the pattern: per list, its title, the empty-state text, `sortable`, a `summary(item)` (the row's text + icon/swatch/thumbnail), its form schema and default values, and its `Fields` component. |
| `client/src/admin/components/profile/profile-form.tsx` | Create | The main form: react-hook-form + `zodResolver(updateProfileBodySchema)`, photo through `MediaPicker` (choose / change / remove), Save sends only dirty fields, server `details` → `setError`, leave guard via `hooks/use-unsaved-changes.ts`. |
| `client/src/admin/components/profile/list-section.tsx` | Create | Generic section: header with **Add**, rows with summary + Edit + Delete (`ConfirmDialog`), drag handle and keyboard reorder with `@dnd-kit` (same setup as `components/posts/block-editor.tsx`) when `sortable`, a skeleton while loading, error state with retry, and an empty state (prompt + Add). |
| `client/src/admin/components/profile/item-dialog.tsx` | Create | Generic add/edit dialog: react-hook-form with the list's schema, renders the list's `Fields`, inline errors, server `details` (`400`, `409` on skill `name`) → `setError`. |
| `client/src/admin/components/profile/list-fields.tsx` | Create | The per-list fields: social (platform select + handle/URL), fact (icon, label, value), story (textarea), skill (name, icon, tone), project (name, type, colour input + hex, URL, image via `MediaPicker`), experience (role, organization, start/end year, "I work here now" which clears and disables end year, description), service (label, icon, tone). |
| `client/src/admin/components/profile/icon-picker.tsx`, `tone-picker.tsx` | Create | Icon grid from `ICON_NAMES` (`iconFor`), and a 3-option tone radio group. |
| `client/src/admin/pages/profile-page.tsx` | Create | `ProfileForm`, then the 7 `ListSection`s with an in-page jump list. |
| `client/src/admin/admin-app.tsx` | Change | Route `profile` → `ProfilePage`; remove it from the placeholder `SECTIONS`. |

## Open questions
- Deviation from `docs/api.md`: `PUT /<list>/order` returns the full reordered list (same shape as `GET`) instead of `[{ id, sortOrder }]`, because story paragraphs use `position`. The doc example gets updated.
- Docs to update: `api.md` (field rules, limits, order response, the `409` order mismatch), `admin.md#profile` (Built row, behaviour), `architecture.md` (the profile-lists pattern, `shared/src/icons.ts`), `ui.md` (`ICON_NAMES` moved to shared), `errors-and-validation.md` if the merged-row PATCH check needs a note.

## QA Scenarios
1. **Happy path:** On `<admin>/profile`, change the tagline, pick a new photo, Save → `PATCH /api/v1/admin/profile` `200`; the home page shows the new tagline and photo. Add a skill "Go" (icon `code`, tone `SKY`), drag it to the top → `PUT /api/v1/admin/skills/order` `{ ids: [...] }` `200`; the order survives a reload.
2. **Auth boundary:** `GET /api/v1/admin/profile` with no cookie → `401`; a `POST /api/v1/admin/facts` with a session but no `X-CSRF-Token` → `403`; an expired session in the UI → password page.
3. **Role / exposure:** `GET /api/v1/admin/profile` never contains `passwordHash`, `failedLoginCount` or `lockedUntil`; `PATCH` with `{ "passwordHash": "x" }` → `400 Nothing to update` (the key is stripped, nothing changes).
4. **Validation:** Experience with `isCurrent: true, endYear: 2024` → `400` on `endYear`; `startYear: 2022, endYear: 2020` → `400` on `endYear`; PATCH `{ isCurrent: false }` on a current role with no end year → `400` on `endYear`. Résumé `javascript:alert(1)` → `400` on `resumeUrl`. An unknown icon `rocket-ship` → `400` on `icon`. Each shows inline under its field.
5. **Edge cases:** A duplicate skill name → `409 CONFLICT` under `name`. `PUT /api/v1/admin/story-paragraphs/order` with a missing or extra id → `409`, and the UI rolls back the drag. `PUT /api/v1/admin/experiences/order` → `404`. `PATCH /api/v1/admin/skills/999` → `404 RECORD_NOT_FOUND`. Deleting a project's image in the media library → the project keeps working with `image: null`. An empty list shows its prompt and Add button.

## Verification
- `npm run typecheck` and `npm run lint` across workspaces.
- Supertest suites against `my_portfolio_test` (written later with the tests skill): profile GET/PATCH, the list CRUD for one list per order type (skills, story paragraphs, experiences), reorder transaction + mismatch, auth/CSRF.
- Manual: run the scenarios above in the dev server, checking the public home/about pages after each change.
