# About page (/about)

## Context
`/about` still falls through to NotFoundPage, though the Home hero and About card link to it. This adds the public About page: intro with photo and facts, "My story" with the quote, a URL-filtered journal of StoryCards, and a newsletter band (`source: ABOUT`). It uses the existing public APIs only and reuses the Blog page's pieces (pills, pagination, URL params, `useSubscribe`).

## Goal
Visitors learn who the owner is, read their story, browse journal entries by kind and subscribe from `/about`.

## Docs referenced
- docs/architecture.md: page in `pages/`, feature components in `components/about/`, shared pieces in `components/content/`, helpers in `lib/`.
- docs/database.md: `SiteOwner` gives `intro`, `quote`, `latestTrip`, `resumeUrl` and `photo` (Media), plus ordered `ProfileFact` and `StoryParagraph`. Journal kinds are JOURNAL categories (filtered by **name**).
- docs/api.md: `GET /api/v1/profile` (`PublicProfile`, `404 PROFILE_NOT_FOUND`); `GET /api/v1/categories?section=JOURNAL`; `GET /api/v1/posts?type=JOURNAL&category=<name>&page=&limit=` + `meta`; `POST /api/v1/subscribers` (429 after 5 per 10 min).
- docs/ui.md: About = intro with photo and fact pills, "My story" paragraphs with a quote, journal FilterPills (All + kinds, with counts) + StoryCard grid, newsletter band (source `ABOUT`). Journal grid = auto-fill min 300px. StoryCard / FilterPillGroup / NewsletterForm specs. Image alt from `Media.altText`. Skeleton / ErrorState / empty rules. One `h1` per page.
- docs/security.md: `resumeUrl` goes in an `href`, so it passes through `safeExternalUrl` (http/https only).
- docs/coding-standards.md + vercel-react-best-practices: hooks at the top so profile, categories and posts start together (`async-parallel`); route lazy-loaded (`bundle-dynamic-imports`); ternaries.

## Database / Shared / Server
None.

## Client
| File | Create / Change | What |
| ---- | --------------- | ---- |
| client/src/lib/blog-params.ts → client/src/lib/list-params.ts | Rename | `readListParams` / `listSearch` (same logic), used by Blog and About. `blog-page.tsx` imports are updated. |
| client/src/components/content/newsletter-band.tsx | Create | Dark `bg-dark rounded-2xl` band: inverse SectionTitle `h2` + NewsletterForm `inverse`, given a `source`, `title` and `description`, wired to `useSubscribe`. |
| client/src/components/blog/blog-hero.tsx | Change | Keeps its own layout (`h1`); no behaviour change. (The band is a separate `h2` component.) |
| client/src/components/about/about-intro.tsx | Create | Two-column auto-fit grid. **Text:** `h1` "Hi, I'm {name}." (accent on the name), intro, then fact pills (`ul` of pill chips: icon via `iconFor` + label + value). Buttons: "Read my journal" (primary, arrow) scrolls to `#journal` (smooth unless reduced motion, via `usePrefersReducedMotion`) and focuses its heading; "Résumé" (secondary, `file-text` icon) only when `safeExternalUrl(resumeUrl)` is http(s). **Photo:** `aspect-[4/5] rounded-2xl` `<img>` with `altText`, or a `GRADIENT_FILLS[0]` placeholder with the initials when there's no photo. A glass Badge "Latest trip · {latestTrip}" (`map-pin`) sits bottom-left only when `latestTrip` is set. |
| client/src/components/about/my-story.tsx | Create | SectionTitle `h2` (eyebrow "My story", "A little **about me**"), paragraphs in a 680px reading column, then `<figure><blockquote>“{quote}”</blockquote><figcaption>— {name}</figcaption></figure>` (lavender-100 panel, primary-400 left rule; provisional). Rendered only if there are paragraphs or a quote. |
| client/src/components/about/about-skeletons.tsx | Create | `IntroSkeleton` and `StorySkeleton` (same `Busy` pattern). Journal reuses `StoryGridSkeleton` (home) and `PillRowSkeleton` (blog). |
| client/src/pages/about-page.tsx | Create | `useProfile()`, `useCategories('JOURNAL')` and `usePostsPage({ type: 'JOURNAL', category, page, limit: 9 })`, all at the top. **Intro + story:** skeletons → content; profile error → ErrorState `size="page"` ("This page isn't set up yet" for `PROFILE_NOT_FOUND`, otherwise the generic message + retry). The journal and newsletter still render below. **Journal** (`<section id="journal">`, SectionTitle "From my **journal**"): pills "All" + kinds with `postCount` (click → `setSearchParams(listSearch({ category, page: 1 }))`); StoryCard grid; Pagination when there are more than 9 (links carry `#journal`). States: skeletons; ErrorState + retry; "No stories in this category yet." (+ "All stories" button) / "No stories yet."; a page past the end → link to page 1. **Newsletter band** (`source="ABOUT"`, "Stories in your inbox"). **Head:** `<title>` "About — {name}" (or "About"), meta description = tagline, or a default. Retries show skeletons (`isPending \|\| isError && isFetching`), as on Blog. |
| client/src/routes.tsx | Change | Add `/about`, lazy-loaded, with `ErrorBoundary: RouteError`. |
| docs/ui.md | Change | About row: built files, provisional bits (fact pill chips, quote figure, photo placeholder, latest-trip badge, newsletter band), URL `?category=<kind>&page=<n>`, states. Drop `/about` from the NotFoundPage note. |

## Open questions
- **Journal pagination:** 9 per page with the same numbered Pagination as Blog. The request didn't mention paging, but without it the journal would cut off silently. Say if you'd rather show only the latest 9 with no paging.
- **Provisional styling** (not in the design): fact pill chips, the quote figure, the photo placeholder and the newsletter band copy. Recorded in ui.md as provisional.
- **Rename** `blog-params.ts` → `list-params.ts` so both pages share it: a small refactor of uncommitted Blog code.
- The Home and Blog changes are still uncommitted in this working tree.

## QA Scenarios
1. **Happy path:** open `/about` → `h1` "Hi, I'm Alex Morgan.", intro, fact pills, photo (or gradient placeholder) with "Latest trip · Kyoto, Japan", My story + quote, journal pills "All / Travel / …" with counts, StoryCards, dark newsletter band.
2. **Buttons:** "Read my journal" scrolls to the journal and focuses its heading. "Résumé" shows only when `resumeUrl` is an http(s) URL; with `resumeUrl: null` or `javascript:…` there's no button.
3. **URL filter:** click "Travel" → `/about?category=Travel`, grid filters, page stays at the journal; Back → `/about`; open `/about?category=travel` directly → "Travel" active.
4. **Newsletter:** `reader@example.com` → "Subscribed" (request body `source: "ABOUT"`); 6th try in 10 min → 429 → "Too many sign-up attempts…".
5. **Empty / missing:** no photo → gradient placeholder; no `latestTrip` → no badge; no paragraphs and no quote → no My story section; `?category=Nope` → "No stories in this category yet."
6. **Loading / error:** slow API → intro, story, pill and card skeletons. API down → profile ErrorState with retry and journal ErrorState with retry, newsletter band still shown. No profile row → "This page isn't set up yet".

## Verification
`npm run typecheck`, `npm run lint`, `npm test -w client`. Then with the dev servers running, walk through QA 1–6 at `http://localhost:5173/about`, including back/forward and stopping the API server.
