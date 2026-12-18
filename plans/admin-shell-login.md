# Admin entry: secret route, password page and shell (client)

## Context
The server auth API is merged (`/api/v1/admin/auth/*`), but the client has no way in. This adds the admin entry point: the secret route, the session check (`/me` → refresh once → password page), the password page, an admin API client (CSRF header, 401 → refresh once → retry), and the admin shell with placeholder pages and logout. All of it sits in a lazy chunk the public site never loads. Decided with the user: **only a SHA-256 of the admin path goes into the bundle** (docs/admin.md's TBD), not the path itself.

## Goal
The owner opens `<ADMIN_PATH>`, logs in, sees the admin shell (Dashboard, Posts, Categories, Media, Profile, Subscribers) and can log out. Visitors can't find the path in the public JS, and the admin code isn't in the public bundle.

## Docs referenced
- docs/admin.md: secret path, lazy separate bundle, no public links, noindex; access flow (`/me` after one refresh, else the password page); password page error states (401 "Invalid password", 423 locked + form disabled, 429 "Too many attempts, try again shortly."); a 401 on any request goes back to the password page; page routes `<admin>`, `/posts`, `/categories`, `/media`, `/profile`, `/subscribers`. **TBD "keep the path out of the public bundle"** → resolved here.
- docs/auth.md: cookies (`admin_csrf` readable at `/`), the `X-CSRF-Token` header on POST/PUT/PATCH/DELETE, refresh needs CSRF, the client role check is UX only, `fetch` with credentials.
- docs/api.md: auth routes and responses (`{ owner: { id, name } }`), error codes.
- docs/ui.md (admin layout patterns): a single centred card for the password page; shell with side nav and a top bar with logout (look **TBD** → provisional); reuse public tokens and components.
- docs/security.md: `VITE_` variables are public, so the admin path must not be one; env changes go into `.env.example`.
- docs/coding-standards.md + vercel-react-best-practices: TanStack Query for the session; `bundle-dynamic-imports` (`React.lazy` + `Suspense`); no new dependencies.
- docs/architecture.md: client layout → a new `client/src/admin/` folder for the separate bundle.

## Database / Shared / Server
None (reuses `loginBodySchema`, `AuthResult` from shared).

## Client
| File | Create / Change | What |
| ---- | --------------- | ---- |
| client/vite.config.ts | Change | `loadEnv(mode, cwd, '')` reads **`ADMIN_PATH`** (no `VITE_` prefix, so it's never exposed). It's validated with the server's rule (`/` + ≥ 12 of `[A-Za-z0-9_-]`); a bad value **fails the build**, and a missing one disables admin with a warning. `define: { __ADMIN_PATH_HASH__: '"<sha256 hex of the path>"' }` (empty string when disabled). |
| client/vitest.config.ts | Change | The same `define`, with a fixed test path. |
| client/src/env.d.ts | Create | `declare const __ADMIN_PATH_HASH__: string;` |
| client/.env.example | Change | `ADMIN_PATH=` with a comment: must equal `server/.env`'s value; not `VITE_`; only its hash is bundled. |
| client/src/lib/admin-gate.ts | Create | `matchAdminBase(pathname): Promise<string \| null>`: SHA-256 of the first path segment (`crypto.subtle`) compared with `__ADMIN_PATH_HASH__`; returns `/<segment>` on a match. Never matches when the hash is empty or `crypto.subtle` is missing. |
| client/src/pages/catch-all-page.tsx | Create | Replaces the `*` route. While the check runs it renders nothing. On a match: `<Suspense>` + `React.lazy(() => import('@/admin/admin-app'))` with `basePath`. Otherwise: `NotFoundPage`. |
| client/src/routes.tsx | Change | `{ path: '*', Component: CatchAllPage, ErrorBoundary: RouteError }`. |
| client/src/lib/api.ts | Change | Export a general `apiRequest<T>(path, { method, body, headers, signal })` (GET/POST/PUT/PATCH/DELETE), built from the existing `request()`; `apiGet` / `apiPost` unchanged. |
| client/src/admin/lib/admin-api.ts | Create | `adminRequest<T>(method, path, body?)` → `/api/v1/admin…`. Adds `X-CSRF-Token` (read from the `admin_csrf` cookie) on state-changing methods. On **401** (except `/auth/login`, `/auth/refresh`): **one shared in-flight refresh** (`POST /auth/refresh` with CSRF), then retries the request once. If the refresh or the retry fails → `notifySessionExpired()` and the `ApiError` is thrown. `onSessionExpired(listener)` to subscribe. |
| client/src/admin/hooks/use-admin-session.ts | Create | Query key `['admin', 'me']`; queryFn = `adminRequest('GET', '/auth/me')`, mapping a final 401 to **`null`** (logged out). `useLogin()` (POST `/auth/login`, then sets `['admin', 'me']`). `useLogout()` (POST `/auth/logout`, ignoring 401; then removes every `['admin', …]` query and sets me to `null`). Subscribes to `onSessionExpired` → me = `null`, admin queries cleared. |
| client/src/admin/admin-app.tsx | Create | The lazy root: `<title>Admin</title>` + **`<meta name="robots" content="noindex, nofollow">`**. Session loading → a centred spinner card. Network/5xx → ErrorState + retry. `null` → `PasswordPage`. Owner → `AdminShell` + descendant `<Routes>`: index Dashboard, `posts`, `categories`, `media`, `profile`, `subscribers`, `*` → admin "Page not found". |
| client/src/admin/pages/password-page.tsx | Create | A centred card (`min-h-dvh grid place-items-center`, `max-w-[400px]`, BentoCard look): `h1` "Admin login", `Input` type password (`autoComplete="current-password"`, autofocus), submit Button ("Log in" / "Logging in…", disabled while pending). Client check with `loginBodySchema`. Errors under the field: 401 "Invalid password"; 400 → the field message; **423** → "Too many failed attempts. The account is locked for 15 minutes." and the form disabled (15-minute client timer, or reload); **429** → "Too many attempts, try again shortly."; network/5xx → "Something went wrong. Please try again." The field is cleared after an error. |
| client/src/admin/components/admin-shell.tsx | Create | Provisional layout: a `w-60` side nav (`<nav aria-label="Admin">`, `NavLink`s with Lucide icons: Dashboard `layout-dashboard`, Posts `file-text`, Categories `tags`, Media `image`, Profile `user`, Subscribers `mail`; active = `accent-600` pill, `aria-current`). It collapses to a horizontally scrolling row under `md`. Top bar: the owner's name + a secondary sm "Log out" Button (loading while pending). Content in `<main>`. |
| client/src/admin/pages/placeholder-page.tsx + dashboard/posts/categories/media/profile/subscribers entries | Create | One `AdminPlaceholderPage({ title, description })` (`h1` + muted "Coming soon" card); each route renders it with its own title and the docs/admin.md one-liner. |
| docs/admin.md, auth.md, security.md, architecture.md, ui.md | Change | admin.md: the path TBD resolved (hash-only, catch-all, `ADMIN_PATH` in `client/.env`), entry files. auth.md: client flow (single-flight refresh, retry once, session-expired). security.md: the client `ADMIN_PATH` variable (not `VITE_`, build-time only). architecture.md: `client/src/admin/`. ui.md: password page + shell built (provisional). |

## Open questions
- **Hosting must serve the SPA for that path** (all unknown paths → `index.html`), as for every client route. Vite dev already does. The page's `X-Robots-Tag: noindex` header then has to come from the host config; the `<meta robots>` tag covers it in the meantime.
- **What the bundle still reveals:** the admin chunk's file name (e.g. `admin-app-[hash].js`) shows that an admin area exists, but not its path. The chunk can be given a neutral name if you prefer.
- **Account page** (change password) is in docs/admin.md but not in your list, so it's left for later. Logout is in the top bar.
- **Lockout timer:** the server doesn't say when the lock ends, so the form stays disabled for 15 minutes from the 423, or until a reload.
- Placeholder pages only: no data calls yet (`/admin/stats` etc. don't exist).

## QA Scenarios
1. **Happy path:** set `ADMIN_PATH` in `client/.env` (same as the server's) → open `http://localhost:5173<ADMIN_PATH>` → password page (with `<meta name="robots" content="noindex, nofollow">`) → correct password → shell with Dashboard; click Posts → `<ADMIN_PATH>/posts`, "Posts" active; reload keeps you logged in (`/me` 200).
2. **Auth boundary:** wait out (or delete) the access cookie → the next `/me` gets 401 → refresh 200 → retried, still in the shell. Delete the session row (logout elsewhere) → refresh 401 → password page. Log out → API called, cookies cleared, password page; Back doesn't show admin content.
3. **Errors on login:** wrong password → "Invalid password", field cleared. 5 wrong → 423 lock message, form disabled. 11 attempts in 15 min → "Too many attempts, try again shortly." Empty submit → "Password is required", no request sent.
4. **CSRF:** logout sends `X-CSRF-Token` equal to the `admin_csrf` cookie (DevTools); refresh sends it too; `GET /me` doesn't need it.
5. **Public bundle:** `npm run build -w client`, then `grep -r "<ADMIN_PATH>" client/dist` finds **nothing**; the admin code is only in its own chunk and isn't requested on `/`, `/blog` or a 404 page (Network tab). `/studio-wrong` → normal "Page not found".
6. **Role boundary:** the public pages contain no link to the admin path (grep `client/src` outside `admin/`); without a session, `GET /api/v1/admin/auth/me` → 401 and no admin UI is shown.

## Verification
`npm run typecheck`, `npm run lint`, `npm test -w client` (existing suites, with the new `define`), `npm run build -w client` + the dist grep from QA 5. Then walk QA 1–4 in the browser with the dev servers running.
