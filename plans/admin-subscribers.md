# Admin subscriber management

## Context
The admin's **Subscribers** page is still a placeholder (`client/src/admin/admin-app.tsx` `SECTIONS`). Newsletter sign-ups are stored (`POST /api/v1/subscribers`), but the owner can't see, deactivate or export them. `docs/api.md#subscribers` and `docs/admin.md#subscribers` sketch three routes and the page. Some details are still TBD there, such as the CSV columns; this plan fills them in.

## Goal
The owner can browse subscribers (search by email, filter by active status and source, newest first, paginated), see the total and active counts, deactivate or reactivate one (rows are never deleted), and download the list as a CSV. The CSV follows the current search and filters.

## Docs referenced
- docs/architecture.md: routes → controllers → services; admin client in `client/src/admin/{pages,components,hooks,lib}`.
- docs/database.md#subscribers: `Subscriber` (`ownerId`, `email` citext unique, `source` `BLOG|POST|ABOUT`, `subscribedAt`, `isActive`); unsubscribing sets `isActive` false and never deletes the row.
- docs/api.md: response envelope + `meta` pagination; `SUBSCRIBER_NOT_FOUND` 404; the export is the only non-JSON response, with `Content-Type: text/csv` and `Content-Disposition: attachment`.
- docs/auth.md: `requireAdmin` (`req.owner.id`), and `requireCsrf` on the PATCH.
- docs/security.md: CSV cells starting with `=`, `+`, `-` or `@` are escaped (formula injection).
- docs/errors-and-validation.md: query and params validated with shared Zod schemas; `400 VALIDATION_ERROR`.
- docs/admin.md#subscribers: table columns, empty states ("No subscribers yet" / "No subscribers match"), list error with retry, export error toast.
- docs/coding-standards.md: TanStack Query, `adminRequest`/`adminRequestPage`, `Promise.all` for independent queries.

## Database
None. Lists are small; `owner_id` is already indexed, and the unique `email` serves exact lookups. Search is `email ILIKE %q%` (citext, case-insensitive).

## Shared
| File | Create / Change | What |
| ---- | --------------- | ---- |
| `shared/src/subscribers.ts` | Change | `AdminSubscriber` (`id`, `email`, `source`, `subscribedAt` ISO string, `isActive`), `SubscriberSource`, and `SubscriberCounts` (`all`, `active`: the whole list, unaffected by filters). |
| `shared/src/api.ts` | Change | `ApiSuccess<T, M extends PaginationMeta = PaginationMeta>` so a list can add fields to `meta`; `SubscribersMeta = PaginationMeta & { counts: SubscriberCounts }`. |
| `shared/src/validators/subscribers.ts` | Change | `subscriberSourceSchema` (reused by `subscribeBodySchema`). `subscriberFiltersSchema`: `q` (trimmed, ≤ 100, `""` → undefined), `active` (`"true"` / `"false"` → boolean), `source`. `listSubscribersQuerySchema` = filters + `page` (≥ 1, default 1) + `limit` (1–100, default 25). `exportSubscribersQuerySchema` = filters only. `updateSubscriberBodySchema` = strict `{ isActive: boolean }`. `subscriberIdParamsSchema`. |

## Server
| File | Create / Change | What |
| ---- | --------------- | ---- |
| `server/src/services/admin-subscribers.ts` | Create | `buildWhere(ownerId, filters)` (shared by list and export: `ownerId`, `email contains q` with `mode: 'insensitive'`, `isActive`, `source`). `listSubscribers(ownerId, query)`: one `Promise.all` of `findMany` (`orderBy [{ subscribedAt: 'desc' }, { id: 'desc' }]`, skip/take), the filtered `count`, and two whole-list counts → `{ items, meta }`. `setSubscriberActive(ownerId, id, isActive)`: `updateMany({ where: { id, ownerId } })`; 0 rows → `404 SUBSCRIBER_NOT_FOUND`; returns the row. `exportSubscribers(ownerId, filters)`: every matching row, same order, explicit select (no `ownerId`). |
| `server/src/lib/csv.ts` | Create | `toCsv(header, rows)`: RFC 4180 (comma separators, CRLF line ends, a field with `"`, `,`, CR or LF is quoted with `""` doubled) plus formula safety: a cell starting with `=`, `+`, `-`, `@`, tab or CR gets a leading `'`. Starts with a UTF-8 BOM so Excel reads non-ASCII emails correctly. |
| `server/src/controllers/admin-subscribers.ts` | Create | `getSubscribers` (`{ success, data, meta }`), `patchSubscriber`, and `exportSubscribersCsv`: `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="subscribers-YYYY-MM-DD.csv"`, `Cache-Control: no-store`; columns `email,source,subscribedAt,isActive` (ISO 8601 UTC, `true`/`false`). |
| `server/src/routes/admin/subscribers.ts` | Create | `requireAdmin` on all. `GET /` (validate query), `GET /export` (validate query; registered before `/:id`), `PATCH /:id` (`requireCsrf`, validate params + body). No DELETE. |
| `server/src/routes/admin/index.ts` | Change | Mount `/subscribers`. |

## Client
| File | Create / Change | What |
| ---- | --------------- | ---- |
| `client/src/admin/lib/admin-api.ts` | Change | `adminRequestPage` gains the meta type parameter. New `adminDownload(path)`: fetch with cookies through the same `withRefresh` (one refresh on 401); a non-OK response parses the JSON error into `ApiError`; returns `{ blob, filename }` (the filename read from `Content-Disposition`). |
| `client/src/admin/hooks/use-admin-subscribers.ts` | Create | `useAdminSubscribers(filters)` (`placeholderData: keepPreviousData`, key `['admin', 'subscribers', filters]`), `useSetSubscriberActive()` (toast "Subscriber deactivated" / "reactivated", invalidates the list), `useExportSubscribers()` (downloads through an object URL + `<a download>`, then revokes it; error toast). |
| `client/src/admin/pages/subscribers-page.tsx` | Create | Header with the counts ("212 active of 240") and **Export CSV** ("Export 37 subscribers" when filtered; disabled while 0 or exporting). Filters kept in the URL like `posts-page.tsx` (`?q=&active=true&source=BLOG&page=2`): debounced email search, an Active / Inactive / All filter, a Source filter, Clear filters. Skeleton, `ErrorState` with retry, the two empty states from the docs, `Pagination` (`components/content/pagination`). |
| `client/src/admin/components/subscribers/subscribers-table.tsx` | Create | Columns: email, source, signed up (formatted date), status `Badge` (Active / Inactive), and a Deactivate / Reactivate button per row (disabled while that row is saving). No confirm dialog: the action is reversible. |
| `client/src/admin/admin-app.tsx` | Change | Route `subscribers` → `SubscribersPage`; remove the last placeholder from `SECTIONS`. |

## Open questions
- Docs to update: `api.md#subscribers` (query params, response with `meta.counts`, PATCH body, export columns and filters, the dated filename instead of `subscribers.csv`, 404 code), `admin.md#subscribers` (Built row, counts, filters, reactivate, export follows filters), `security.md` (the full CSV escaping rule, including tab/CR and quoting), `architecture.md` (`lib/csv.ts`).
- Reactivating a subscriber who unsubscribed is allowed, as requested. A later public unsubscribe flow could make this a consent question, but none exists today.

## QA Scenarios
1. **Happy path:** On `<admin>/subscribers`, type `gmail` → after the debounce, `GET /api/v1/admin/subscribers?q=gmail` shows only matching emails, newest first, with "N active of M" in the header. Click **Deactivate** on a row → `PATCH /api/v1/admin/subscribers/88` `{ "isActive": false }` `200`; the badge turns Inactive and the active count drops by 1. **Reactivate** restores it.
2. **Export:** With `?source=BLOG&active=true`, click **Export CSV** → `GET /api/v1/admin/subscribers/export?source=BLOG&active=true` downloads `subscribers-2026-12-19.csv` with header `email,source,subscribedAt,isActive` and only those rows. A subscriber stored as `=HYPERLINK("x")@a.com` appears as `"'=HYPERLINK(""x"")@a.com"`.
3. **Auth boundary:** `GET /api/v1/admin/subscribers` and `/export` with no session → `401` (the export returns JSON, not a CSV); `PATCH` without `X-CSRF-Token` → `403`. An expired session in the UI refreshes once, then shows the password page.
4. **Role boundary:** No public route returns subscriber data: `POST /api/v1/subscribers` still answers `{ subscribed: true }` only. Admin responses never include `ownerId`.
5. **Validation:** `?active=maybe` → `400` on `active`; `?limit=500` → `400`; `PATCH` with `{ "isActive": "no" }` or `{ "email": "x" }` → `400`; `PATCH /api/v1/admin/subscribers/abc` → `400` on `id`; an unknown id → `404 SUBSCRIBER_NOT_FOUND`.
6. **Edge cases:** No subscribers → "No subscribers yet" and Export disabled; a search with no match → "No subscribers match" with Clear filters; page 3 of a list that shrank to one page → the empty-match state with Clear filters; an email containing a comma or quote is still one CSV field.

## Verification
- `npm run typecheck` and `npm run lint` across workspaces.
- Unit tests for `toCsv` (quoting, CRLF, formula prefixes, BOM); Supertest against `my_portfolio_test` for list filters/pagination/counts, PATCH (404, owner scope, CSRF), and export headers and body.
- Manual: the scenarios above in the dev server, then open the downloaded CSV in a spreadsheet app to check the columns and that no cell runs as a formula.
