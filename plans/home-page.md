# Home page

## Goal
The public Home page at `/`, built from the design-system components and live API data: a bento grid with the hero, About, Skills, featured posts, the latest three journal stories, Projects, Experience, Services and a dark contact tile. Every section has a loading skeleton, a friendly error with retry, and is hidden when it has nothing to show.

## Context
This is the first real page, so it also brings in the client's routing and data layer. Your decisions:
- **Routing:** React Router v7.
- **Fetching:** TanStack Query.
- **Stored icon names:** a curated map.
- **Social links:** text pills with generic icons, because Lucide 1.x has no GitHub or LinkedIn icon.

The scaffold `App.tsx` and the `main.tsx` path check are replaced by a route table. The components exist from `ui-components`; the API routes exist from `public-profile-api` and `public-posts-api`. Skeleton, empty and error visuals are **TBD** in ui.md. You asked for them, so they're built from existing tokens and marked provisional in ui.md, as with NewsletterForm.

## Docs referenced
- docs/ui.md: page shell (`max-w-container px-6`, `animate-fade-up` on the route root); bento (auto-fit, min 440px, gap 24px, at most one tinted tile per row); the Home hero (`bg-hero` + soft lavender glow, `rounded-2xl`, a "Hi, I'm…" chip with the initials circle, "portfolio." in `text-hero` with a `primary-400` full stop); Home bento tiles; "From my journal" (SectionTitle + 3 StoryCards); one `h1` per page; image alt from `altText`.
- docs/api.md: `GET /api/v1/profile` (`PublicProfile`), `GET /api/v1/posts` (`PostCard[]`, `publishedAt` as `YYYY-MM-DD`), the error shape `{ success: false, error: { code, message } }`.
- docs/errors-and-validation.md: the client throws a typed `ApiError` (`status`, `code`, `message`); 500 or network failure → a generic message with retry.
- docs/database.md: `SocialLink.platform` is `linkedin | github | mail | at-sign`; Skill, Service and ProfileFact store a Lucide icon name; `Project.color`; experiences arrive current first.
- docs/security.md: stored URLs end up in `href`s, so only `http:`, `https:` and `mailto:` are allowed.
- docs/architecture.md and docs/coding-standards.md: pages arrange components and fetch data; React rules (`async-parallel`: the three requests start together; `bundle-dynamic-imports`: the dev route stays lazy).

## Database / Shared / Server
None. The page uses the existing `PublicProfile`, `PostCard` and `ApiError` types from `@my-portfolio/shared`.

## Client
**Routing and data**
| File | Create / Change | What |
| ---- | --------------- | ---- |
| client/package.json | Change | Add `react-router` (v7) and `@tanstack/react-query` (v5). |
| client/src/router.tsx | Create | `createBrowserRouter`: `/` → HomePage; `/dev/components` (lazy, added only when `import.meta.env.DEV`); `*` → NotFoundPage, which also covers `/posts/:slug`, `/blog` and `/about` until those pages exist. |
| client/src/main.tsx | Change | `QueryClientProvider` + `RouterProvider`; the path check goes. |
| client/src/lib/query-client.ts | Create | `QueryClient`: `staleTime` 5 min; retry network/5xx errors once, never 4xx. |
| client/src/lib/api.ts | Create | `apiGet<T>(path, { signal })`: fetch, parse `{ success, data, error }`, and throw `ApiError` (`status`, `code`, `message`, `details`). A network failure becomes `ApiError(0, 'NETWORK_ERROR', …)`. |
| client/src/hooks/queries.ts | Create | `useProfile()` and `usePosts(params)`, with query keys `['profile']` and `['posts', params]`, built on `apiGet`. |
| client/src/lib/format.ts | Create | `formatDate('2026-11-20')` → "Nov 20, 2026" (UTC, so no day shift), `formatReadTime(6)` → "6 min read", `formatYears(start, end, current)` → "2022 — Present". |
| client/src/lib/icon-registry.ts | Create | Allowed stored icon names → Lucide components: about 30 common ones, including the ones in api.md (`atom`, `layout`, `map-pin`, `code`, `palette`, `database`, `server`, …). An unknown name falls back to a neutral icon. Exports the names, for the future admin icon picker. |
| client/src/lib/links.ts | Create | `socialLinkHref(link)`: a URL is used as is if `http(s)`; a handle becomes `github.com/<h>` or `linkedin.com/in/<h>`; `mail` → `mailto:`; an `at-sign` handle has no link (plain pill). `safeExternalUrl(url)` allows only `http:`, `https:` and `mailto:`. |
| client/src/App.tsx, App.css, assets/{hero.png,react.svg,vite.svg} | Delete | Vite scaffold, unused once the router is in. |
| client/index.html | Change | Drop the scaffold `<title>client</title>`; pages render `<title>` and `<meta name="description">` themselves (React 19 puts them in `<head>`). |

**Component changes**
| File | Create / Change | What |
| ---- | --------------- | ---- |
| components/core/button.tsx | Change | `href`: renders the button as a link, through base-ui's `render` prop: a router `<Link>` for paths, an `<a>` for `http`/`mailto`. `surface: 'light' \| 'dark'` switches to the `lavender-300` focus ring on dark backgrounds (ui.md Focus). |
| components/blog/blog-card.tsx, story-card.tsx | Change | The title link becomes a router `<Link to>`, so opening a post doesn't reload the page. Their tests and the dev page get a router wrapper. |
| components/ui/skeleton.tsx | Create | Via `npx shadcn add skeleton`, unedited. |
| components/content/error-state.tsx | Create | **Provisional.** A short friendly message, plus a secondary "Try again" Button with a `rotate-cw` icon that calls `onRetry`. `size: 'section' \| 'page'`. |

**Home sections** (`components/home/`; each takes typed data props and has a matching skeleton)
| File | What |
| ---- | ---- |
| home-hero.tsx | Full-width hero per ui.md. The `h1` reads "Hi, I'm {name} — portfolio." (chip + hero word). Role, tagline, Buttons "Read the blog" (primary, arrow, `/blog`) and "About me" (secondary, `/about`), and the social link pills. |
| about-card.tsx | BentoCard (white): intro, profile facts (registry icon, label, value), and an "About me" link. |
| skills-card.tsx | BentoCard (sky, the row's tinted tile): SkillTiles from `skills` (stored tone → `sky \| blue \| steel`, registry icon). |
| featured-section.tsx | Full-width FeaturedCarousel from the featured posts; `onOpen` navigates to `/posts/:slug`. |
| journal-section.tsx | Full-width: SectionTitle "From my journal" + 3 StoryCards (`href` `/posts/:slug`, `kind` = category name, location, date, read time). |
| projects-card.tsx | BentoCard: a row per project: a 48px square image (`altText`), or a swatch of the stored `color` if it's a valid hex (else `lavender-200`); name, type; linked if `url` is a safe `http(s)` URL. **Provisional** layout (ui.md has no project tile spec). |
| experience-card.tsx | BentoCard with an `<ol>` of TimelineItems (years via `formatYears`; the last item gets `last`). |
| services-card.tsx | BentoCard: SkillTiles from `services`. |
| contact-card.tsx | BentoCard tone `ink`: "Let's work together", a line of text, and a Button `href="mailto:{email}"` (`surface="dark"`) showing the email. |
| home-skeletons.tsx | **Provisional:** skeleton blocks (`bg-ink-100`, pulse, no motion under reduced motion) shaped like each section, inside `aria-busy` containers with sr-only "Loading…". |

**Pages**
| File | Create / Change | What |
| ---- | --------------- | ---- |
| client/src/pages/home-page.tsx | Create | Starts all three queries at once: `useProfile()`, `usePosts({ featured: true })`, `usePosts({ type: 'JOURNAL', limit: 3 })`. Renders `<main className="mx-auto max-w-container px-6 py-section animate-fade-up">` with the bento grid `grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] gap-6`; hero, featured and journal span all columns. In order: hero, About, Skills, featured, journal, Projects, Experience, Services, contact. Profile loading → hero and tile skeletons. Profile error → one page-level ErrorState (`PROFILE_NOT_FOUND` reads "This portfolio isn't set up yet"). Each posts query has its own skeleton or section-level ErrorState, so a failure there doesn't blank the page. Empty lists (no skills, projects, experiences, services, featured or journal posts) hide that tile or section. Title `"{name} — {role}"` (or "Portfolio" while loading); meta description from the tagline. |
| client/src/pages/not-found-page.tsx | Create | Minimal 404: SectionTitle "Page not found" and a Button back to `/`. Title "Page not found". |
| client/src/pages/dev/components-page.tsx | Change | Add ErrorState and the skeletons to the gallery. |

**Tests** (`client/test/pages/home-page.test.tsx`; a helper renders inside a fresh `QueryClient` with retry off and a memory router; `fetch` is stubbed by URL with typed fixtures)
- **With data:** the hero `h1` has the name; social pills have the right `href`s; skills and services render; the carousel shows the featured posts; 3 StoryCards link to `/posts/:slug`; projects show the image (alt from `altText`) and the swatch; the timeline lists the current role first; the contact button is `mailto:`; `document.title` is "{name} — {role}".
- **Loading:** with `fetch` pending, the skeletons are shown (`aria-busy`) and no section content yet.
- **Errors:** profile 500 → the page-level error; "Try again" refetches and the page renders. Journal 500 alone → that section's error, the rest renders; retry recovers it. Profile 404 → the "isn't set up yet" message.
- **Empty:** no featured posts → no carousel; empty skills → no Skills tile.
- **Navigation:** "Read article" in the carousel goes to `/posts/<slug>` (the NotFound route renders there for now).
- **Units:** `lib/format`, `lib/links` (including rejecting `javascript:` URLs) and the icon registry fallback.
- Existing blog-card and story-card tests get the router wrapper.

## Open questions
1. **Featured query:** your spec says `?featured=true` (blog and journal posts); ui.md says `?type=BLOG&featured=true`. I follow your spec. If a featured post is a journal entry, it appears in the carousel too.
2. **SiteNav and SiteFooter** aren't built. ui.md's page shell has them, but your spec doesn't list them, so Home has neither for now.
3. **Provisional, recorded in ui.md:**
   - skeletons, ErrorState, the project rows, the contact tile's text
   - the 404 page
   - the hero `h1` wording
   - the icon registry list
4. **Tinted tiles:** Skills (sky) and contact (ink) are the only tinted ones. Hiding an empty tile shifts the rows, so "one tinted tile per row" can break with sparse data.
5. **Docs to update:**
   - ui.md (Button `href`/`surface`, the provisional states above, the icon registry)
   - architecture.md (`router.tsx`, `lib/api.ts`, `hooks/queries.ts`, `components/home`)
   - coding-standards.md (data fetching with TanStack Query and `ApiError`; client tests use the render helper)
   - security.md (allowed `href` schemes for stored URLs)
   - the `vercel-react-best-practices` "This project" line that says no fetching library is chosen
   - `CLAUDE.md` entries
6. **Uncommitted work:** the newsletter API and UI components are still uncommitted on this branch.

## QA Scenarios
1. **Happy path:** with the server running and seed data, open `http://localhost:5173/` → hero with name, role and tagline; About, Skills, featured carousel, 3 journal stories, Projects, Experience, Services and the dark contact tile; the tab title is "{name} — {role}".
2. **Navigation:** click a story card or "Read article" → the URL becomes `/posts/<slug>` without a full reload (the 404 page shows until the post page exists); "Read the blog" goes to `/blog`.
3. **Role boundary:** drafts never appear in the carousel or journal section (the API filters them), and no admin fields are shown.
4. **Errors:** stop the server and reload → skeletons, then the friendly page error; start the server and click "Try again" → the page renders without a reload.
5. **Empty:** with no featured posts and no services in the DB, those sections are simply absent, with no gaps or headings left behind.
6. **Accessibility:** Tab through the page → the focus ring is visible everywhere (lavender on the dark tile); one `h1`; social links have readable names; skeletons are announced as loading.

## Verification
- `npm run test -w client` and `npm run test -w server`.
- `npm run typecheck`, `npm run lint`, `npm run build -w client` (the dev gallery still isn't in `dist`).
- Manual: `npm run dev`, then scenarios 1, 2, 4 and 6 in the browser.
