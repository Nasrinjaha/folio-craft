# Home page: never break on missing data, always show a loader

## Goal
The Home page (`/`) must not crash or go blank when the backend sends no data, partial data or something unexpected. Every section shows its skeleton loader until its request settles, including while a "Try again" retry is in flight.

## Context
The page already has skeletons, ErrorState and hidden empty sections, but it trusts the response shape completely:
- `{ success: true, data: null }` for the profile → `profile.data.skills.length` throws → React unmounts the tree → **blank page** (there is no error boundary, although errors-and-validation.md#error-handling-on-the-client requires one).
- A profile missing an array (`skills`, `socialLinks`, `facts`, `projects`…) or a post without `category` → same crash.
- Posts `data` that isn't an array → `.length` / `.map` throws.
- After an error, pressing **Try again** leaves the error card on screen with no loader (TanStack Query v5 keeps `status: 'error'` while refetching, so `isPending` is false).

## Docs referenced
- docs/architecture.md: hooks in `client/src/hooks`, helpers in `client/src/lib`, route table in `client/src/routes.tsx`.
- docs/database.md / docs/api.md: no change; `PublicProfile` / `PostCard` shapes and `PROFILE_NOT_FOUND` stay the contract. The client just stops trusting them blindly.
- docs/ui.md#shared-state-rules: skeleton while loading, hidden when empty, ErrorState on failure, "a failing section never blanks the rest of the page".
- docs/errors-and-validation.md: rendering errors are caught by a React error boundary with a fallback.
- docs/coding-standards.md#data-fetching-client: normalising goes in the query hooks; pages keep branching on `error.code`.
- vercel-react-best-practices: requests still start in parallel (`async-parallel`); `rendering-conditional-render` (ternaries).

## Database / Shared / Server
None.

## Client
| File | Create / Change | What |
| ---- | --------------- | ---- |
| client/src/lib/normalize.ts | Create | `normalizeProfile(data: unknown): PublicProfile \| null` returns null if not an object or required strings (`name`, `initials`, `role`) are missing. It defaults every list to `[]` (non-arrays too) and nullable fields to `null`, and drops list items without an `id`. `normalizePosts(data: unknown): PostCard[]` returns `[]` for non-arrays and drops posts missing `id`, `slug`, `title` or `category.name`. Small `isRecord` / `asArray` helpers. |
| client/src/hooks/queries.ts | Change | `useProfile` queryFn: run `normalizeProfile`. If it returns null, throw `new ApiError(404, 'PROFILE_NOT_FOUND', …)` so the existing "isn't set up yet" message shows. `usePosts` queryFn: `normalizePosts`. |
| client/src/pages/home-page.tsx | Change | A section shows its skeleton when `isPending` **or** `(isError && isFetching)` (a retry in flight), via a tiny `isLoading(q)` helper. Same for profile, featured and journal. |
| client/src/components/content/route-error.tsx | Create | Route `ErrorBoundary` component: `ErrorState size="page"` ("Something went wrong", "Reload" retry → `window.location.reload()`), inside the page shell (`max-w-container px-6 py-section`). |
| client/src/routes.tsx | Change | Add `ErrorBoundary: RouteError` to the `/` route (and the dev route), so any render crash shows the fallback instead of a blank page. |
| client/test/lib/helpers.test.ts | Change | Unit tests for `normalizeProfile` / `normalizePosts` (null, `{}`, missing arrays, bad posts). |
| client/test/pages/home-page.test.tsx | Change | New cases: see QA. |

## Open questions
- **Context7 is disconnected** this session. React Router v7's route `ErrorBoundary` and TanStack Query v5's retry `status` / `isFetching` behaviour are from memory. Reconnect Context7 before building if possible.
- docs/ui.md "Error" row: add one line about the route-level fallback. docs/coding-standards.md "Data fetching": add "hooks normalise responses (`lib/normalize.ts`)".

## QA Scenarios
1. **Happy path:** with seeded data, `/` renders the hero, tiles, featured carousel and journal as today, and all existing tests pass.
2. **Loading:** all three requests pending → HeroSkeleton, CardSkeletons, CarouselSkeleton and StoryGridSkeleton are shown (`aria-busy`). Each one is swapped for content as its own request resolves.
3. **Null data:** `/profile` → `{ success: true, data: null }` → "This portfolio isn't set up yet" ErrorState and no crash. `/posts` → `data: null` → featured and journal sections hidden.
4. **Partial data:** profile without `skills`, `projects` or `socialLinks` → the hero and About still render, and those tiles are hidden. A post without `category` is skipped and the rest show.
5. **Backend down:** fetch rejects (network error) → page ErrorState for the profile, and section errors for featured and journal. **Try again** shows the skeleton while retrying, then content or the error again.
6. **Render crash:** a component throws → the route ErrorBoundary shows "Something went wrong" with Reload, not a blank page.

## Verification
`npm run typecheck`, `npm run lint`, `npm test -w client`. Then with the dev servers running: stop the API server and load `/` (errors + retry loader), restart it and click Try again (content appears).

## Amendment (2026-12-19, decided by the user)
With the API down, the Home page showed only error boxes. New rule: **Home keeps its full layout whatever the API returns.**
- Cards with no data keep their title and show a muted EmptyNote ("Nothing to show yet."); the hero falls back to "Hi there" + a generic tagline; featured/journal show a "No … yet" placeholder card.
- Per-section ErrorStates on Home are replaced by **one slim LoadNotice** at the top ("Some content couldn't load right now." + Try again → refetches the failed queries). No notice for `PROFILE_NOT_FOUND`.
- Skeletons still show while loading and while a retry is in flight. docs/ui.md Empty and Error rows updated.
