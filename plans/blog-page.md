# Blog page (/blog)

## Context
`/blog` currently falls through to NotFoundPage, though the Home hero links to it. This adds the public Blog list page: dark hero with newsletter sign-up, category filter pills and a paginated BlogCard grid, using the existing public APIs (no server work). Filter and page live in the URL so links and back/forward work.

## Goal
Visitors browse technical posts by category, page through them, and subscribe to the newsletter from `/blog`.

## Docs referenced
- docs/architecture.md: page in `client/src/pages`, feature components in `components/blog`, hooks in `client/src/hooks`, helpers in `client/src/lib`, route table `routes.tsx`.
- docs/database.md: categories have no slug, so the filter uses the category **name**. Only published posts are public.
- docs/api.md: `GET /api/v1/posts?type=BLOG&category=<name>&page=&limit=` → `PostCard[]` + `meta { page, limit, total }` (unknown category → `[]`; page past the end → `[]` with real `total`; bad page → 400). `GET /api/v1/categories?section=BLOG` → `CategoryWithCount[]`. `POST /api/v1/subscribers` `{ email, source: 'BLOG' }` → always 200; 429 `RATE_LIMITED` after 5 per 10 min.
- docs/ui.md: Blog list hero = `bg-dark` container, inverse SectionTitle, NewsletterForm (`inverse`, source `BLOG`); Blog list = FilterPill row (All + blog categories) + BlogCard grid (auto-fill, min 300px); NewsletterForm states (success / provisional loading + error line); FilterPillGroup label; skeleton / ErrorState / empty rules.
- docs/errors-and-validation.md: `ApiError`; 4xx → server's safe message; 500/network → generic + retry; 400 field errors inline.
- docs/security.md: 429 `RATE_LIMITED` from the subscribe limiter.
- docs/coding-standards.md + vercel-react-best-practices: TanStack Query hooks with stable keys; `async-parallel` (categories and posts start together); `bundle-dynamic-imports` (route lazy-loaded); ternaries for conditionals.

## Database / Shared / Server
None. Reuses `PostCard`, `CategoryWithCount`, `PaginationMeta`, `SubscribeInput`, `SubscribeResult` from `@my-portfolio/shared`.

## Client
| File | Create / Change | What |
| ---- | --------------- | ---- |
| client/src/lib/api.ts | Change | Split the fetch/parse into one internal `request()`. Keep `apiGet` unchanged; add `apiGetPage<T>()` → `{ data, meta }` and `apiPost<T>(path, body)` (JSON). Same `ApiError` mapping. |
| client/src/lib/normalize.ts | Change | Add `normalizeCategories(data)` (drops items without `id`/`name`, `postCount` defaults to 0) and `normalizeMeta(meta, fallbackPage)`. |
| client/src/hooks/queries.ts | Change | `useCategories(section)` key `['categories', section]`. `usePostsPage(params)` key `['posts', 'page', params]` → `{ posts, meta }`. |
| client/src/hooks/use-subscribe.ts | Create | `useSubscribe()` (`useMutation`) → `apiPost('/subscribers')`. Rethrows readable messages: 429 → "Too many sign-up attempts. Please wait a few minutes and try again."; 400 → server message; anything else → "Something went wrong. Please try again." NewsletterForm already shows a rejected message. |
| client/src/lib/blog-params.ts | Create | `readBlogParams(searchParams)` → `{ category: string \| null, page: number }`. Bad or `<1` page → 1; blank category → null. `blogSearch({ category, page })` builds the query string, leaving out `page=1` and an empty category. |
| client/src/components/blog/blog-hero.tsx | Create | `bg-dark rounded-2xl` section: inverse SectionTitle `as="h1"` (eyebrow "Blog", "Explore the **blog**", description), then the newsletter row: NewsletterForm `inverse`, `source="BLOG"`, label "Get new posts by email", `onSubmit` from `useSubscribe`. |
| client/src/components/blog/blog-skeletons.tsx | Create | `PillRowSkeleton` and `BlogGridSkeleton` (6 card-shaped blocks), same `Busy` / `aria-busy` pattern as `components/home/home-skeletons.tsx`. |
| client/src/components/content/pagination.tsx | Create | **Numbered pages** (provisional style, not in the design): `<nav aria-label="Pagination">` with Previous, page numbers (with … when there are more than 7 pages) and Next as router `<Link>`s from a `hrefFor(page)` prop; `aria-current="page"` on the current one; Previous/Next disabled at the ends. Hidden when there's only 1 page. |
| client/src/pages/blog-page.tsx | Create | Reads params with `useSearchParams`. `useCategories('BLOG')` and `usePostsPage({ type: 'BLOG', category, page, limit: 12 })` start together. **Pills:** "All Posts" (UI-only) + one per category with `postCount`; clicking one calls `setSearchParams(blogSearch({ category, page: 1 }))` (push, so back/forward work); active = case-insensitive name match. **Grid:** auto-fill `minmax(min(100%,300px),1fr)`, gap 24px, BlogCards (`formatDate`, `formatReadTime`, `/posts/:slug`). **Pagination** below, then scroll to top on page change. **States:** skeletons while loading (and during retry); posts error → ErrorState + retry; categories error → only "All Posts" shown (the grid still works); empty → "No posts in this category yet" (or "No posts yet" for All) with an "All Posts" button when filtered; page past the end → "This page is empty" with a link to page 1. **Head:** `<title>` "Blog" (or "Blog — {Category}"), meta description. |
| client/src/routes.tsx | Change | Add `/blog`, lazy-loaded via the route's `lazy`, with `ErrorBoundary: RouteError`. |
| docs/ui.md | Change | Blog list rows: built file paths, numbered Pagination (provisional), the empty / error states, and the URL params `?category=<name>&page=<n>`. Remove `/blog` from the NotFoundPage note. |

## Open questions
- **Pagination: numbered pages (chosen).** They map one-to-one onto `?page=N`, so shared links and back/forward show exactly that page. "Load more" would need `?page=3` to mean "pages 1–3" and refetch them all on reload.
- Category in the URL is the **name** (`?category=Engineering`), as the API filters by name. Renaming a category breaks old links, which then show the empty state.
- Context7 was disconnected earlier (React Router 7 `useSearchParams` / route `lazy`, TanStack Query 5 `useMutation`). Reconnect it before building if possible.
- The uncommitted Home page changes from `home-page` are still in this working tree.

## QA Scenarios
1. **Happy path:** open `/blog` → dark "Explore the blog" hero with newsletter, pills "All Posts" + BLOG categories with counts, a grid of up to 12 BlogCards, pagination if `total > 12`. Click "Engineering" → URL `/blog?category=Engineering`, grid filters; Back → URL `/blog`, all posts again.
2. **Pagination / URL:** open `/blog?category=Engineering&page=2` directly → page 2 of Engineering, "2" marked `aria-current`. `/blog?page=abc` → treated as page 1, no 400. `/blog?page=99` → "This page is empty" + link to page 1.
3. **Newsletter:** submit `reader@example.com` → "Subscribed" ✓. Submit `bad` → inline "Enter a valid email address", no request. 6th submit within 10 min → `429` → "Too many sign-up attempts. Please wait a few minutes and try again."
4. **Empty:** a category with 0 posts, or `?category=Nope` → "No posts in this category yet" with an "All Posts" button.
5. **Loading / error:** slow API → pill and grid skeletons. API down → posts ErrorState with Try again (skeleton while retrying); pills fall back to "All Posts".
6. **Role boundary:** draft posts never appear in the grid or the category counts (the public API returns published posts only).

## Verification
`npm run typecheck`, `npm run lint`, `npm test -w client` (existing suites). Then with the dev servers running, walk through QA 1–5 at `http://localhost:5173/blog`, including browser back/forward and stopping the API server.
