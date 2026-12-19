# Public site navigation bar and footer

## Context
The public pages (Home, Blog, About, a post, Not found) each render a bare `<main>`. There's no way to move between them except in-page buttons, and no footer. The design file the user supplied (`reference/Portfolio Site (standalone).html`, byte-identical to the Downloads copy) is a bundled UI kit. Unpacked, it has `SiteNav` (`components/navigation/SiteNav.jsx`) and `SiteFooter`, plus an app shell that puts the nav in a sticky wrapper and the footer under every page. `docs/ui.md` already specs `SiteNav` in detail but leaves the footer "TBD". This builds both and wraps every public page in them, on every screen size.

## Goal
Every visitor, on every public page and screen width, sees a sticky nav bar and a footer:
- **Nav bar:** the owner's initials and name, links to Home / Blog / About me, and a "Let's talk" button, collapsing to a menu below 801px.
- **Footer:** the owner's name, the same links and the social links.

## Docs referenced
- docs/architecture.md: the route table in `client/src/routes.tsx`; shared components under `client/src/components/<area>`; kebab-case files.
- docs/database.md / docs/api.md: no change. Name, initials, role and social links come from the existing `GET /api/v1/profile` (`PublicProfile`).
- docs/ui.md#navigation: the SiteNav spec (bar, brand, link states, `nav` breakpoint 801px, mobile dropdown, sticky at `top-4`); SiteFooter `bg-dark`, white text; accessibility rows for Nav and the skip link (TBD).
- docs/security.md: social hrefs go through the existing `socialLinkView` / `safeExternalUrl` (`lib/links.ts`).
- docs/coding-standards.md and the React skill: TanStack Query, so the nav, Home and About share one cached `['profile']` request; no inline components; derived state over effects.

## Database / Shared / Server
None.

## Client
| File | Create / Change | What |
| ---- | --------------- | ---- |
| `client/src/components/layout/site-nav.tsx` | Create | **SiteNav**, built to `docs/ui.md#navigation`. It's a `<nav aria-label="Main">`, light variant only (no page uses inverse yet). It contains: the brand link to `/` (40px `primary-400` initials square, name, role); React Router `NavLink`s for Home (`end`), Blog and About me, with `aria-current="page"` and the active, hover and default styles from the spec; and a "Let's talk" `Button size="sm"` linking to **`/about`** (as the design does). On a post page the active link comes from the post's type: Journal → About me, Blog → Blog. This reads the cached `usePost(slug)` via `useMatch('/posts/:slug')`, the same query the page itself makes, so there's no extra request. Below `nav:`, the links and button hide behind a `soft` menu IconButton (`Menu` / `X`, `aria-expanded`, `aria-controls`). That opens a dropdown (8px below, `rounded-xl bg-white border-subtle shadow-lg z-20 animate-fade-up`) holding full-width link rows and a full-width "Let's talk". The dropdown closes on a link choice, Esc (focus returns to the button), an outside click, or a route change. It's a disclosure, not a modal, so focus isn't trapped, which settles that TBD. |
| `client/src/components/layout/site-footer.tsx` | Create | **SiteFooter**, built from the design: a `<footer>` card with `bg-dark`, `rounded-2xl`, `p-[clamp(32px,4vw,48px)]`, `mt-[clamp(64px,8vw,96px)]`, `text-white/75`, 14px, wrapping between three groups. (1) A 48px initials square, the name (18px bold white) and a mono 12px line "© {current year} · Built with React & Express". (2) Text links for Home, Blog and About me (white, 500). (3) The owner's social links as `glass` IconButtons with real `href`s from `profile.socialLinks` via `socialLinkView` (the design's placeholder RSS icon is dropped because there's no feed). |
| `client/src/components/layout/site-brand.ts` | Create | Shared non-component bits: `SITE_LINKS` (`/`, `/blog`, `/about`), `SOCIAL_ICONS` moved here from `home-hero.tsx`, and a `useSiteOwner()` built on `useProfile()`. |
| `client/src/components/layout/site-layout.tsx` | Create | The layout route. A "Skip to content" link first (visually hidden until focused, targeting `#content`, which settles the skip-link TBD), then the nav in a `sticky top-4 z-10` wrapper with `mx-auto max-w-container px-6 pt-4`, then `<div id="content" tabIndex={-1}><Outlet /></div>`, then the footer in `mx-auto max-w-container px-6 pb-8`. It also includes React Router's `<ScrollRestoration />`, so a new page starts at the top, as in the design. Pages keep their own `<main>` and container, so no page changes. |
| `client/src/components/home/home-hero.tsx` | Change | Import `SOCIAL_ICONS` from `site-brand.ts` instead of defining it. |
| `client/src/routes.tsx` | Change | Nest `/`, `/blog`, `/about` and `/posts/:slug` under a pathless `{ Component: SiteLayout, ErrorBoundary: RouteError, children }` route. Each child keeps its own ErrorBoundary, so a page error still shows inside the nav and footer. The dev gallery and the `*` catch-all stay outside, because the admin area must never get the public chrome. |
| `client/src/pages/catch-all-page.tsx` | Change | A non-admin path renders `<SiteChrome><NotFoundPage /></SiteChrome>`: the layout's frame, used as a wrapper. `SiteLayout` exports both, sharing one component, so "Page not found" also has the nav and footer. The admin branch is unchanged. |

**Profile not available** (loading, `404 PROFILE_NOT_FOUND`, API down): the bars still render and the links always work.
- **Loading:** the brand shows a 40px `Skeleton` square and a name bar.
- **Failure:** the brand reads "Home" with a house icon (no invented name or logo). The footer drops the name line and the socials, but keeps the links and the copyright.

## Open questions
- **Footer colour:** the design uses flat `steel-900` and `docs/ui.md` says `bg-dark` (the dark gradient). This follows the docs, as `/docs` wins; the difference is small.
- Docs to update: `ui.md#navigation` (SiteNav "Built" notes: the active state on post pages, close rules, no focus trap; SiteFooter contents replacing "TBD"), `ui.md` Public layout (the layout route, skip link, ScrollRestoration, the Footer row in Pages) and the accessibility table (skip link no longer TBD); `architecture.md` (`components/layout/`, the layout route in the route table).

## QA Scenarios
1. **Happy path (desktop, ≥ 801px):** Open `/` → a sticky nav shows the initials, name, role, Home (active), Blog, About me and "Let's talk". Click Blog → `/blog`, Blog becomes active (`aria-current="page"`) and the page starts at the top. The footer shows the name, "© 2026 · Built with React & Express", the links and the owner's social icons opening their real URLs.
2. **Mobile (< 801px):** At 375px wide the links hide and a menu button shows. Tap it → `aria-expanded="true"` and the dropdown appears. Tap About me → `/about` and the menu closes. Reopen it and press Esc → it closes and focus returns to the button. Reopen it and tap outside → it closes.
3. **Every public screen:** `/`, `/blog`, `/about`, `/posts/<blog-slug>` (Blog active), `/posts/<journal-slug>` (About me active), `/nope` (Page not found) and a post that 404s all show the nav and footer. The secret admin path and `/dev/components` show neither.
4. **Role boundary:** The nav and footer only use public `GET /api/v1/profile` fields (`name`, `initials`, `role`, `socialLinks`). No email beyond a `mail` social link the owner added, and no admin link, so the secret admin path isn't revealed.
5. **Edge cases:** With the API stopped, every page still has a working nav ("Home" brand) and a footer without socials. A profile with no social links → no icon group. A long name truncates in the bar instead of wrapping. Keyboard: Tab from page load → "Skip to content" appears first; Enter moves focus past the nav.

## Verification
- `npm run typecheck` and `npm run lint`.
- Manual in the dev server at 1280px, 800px and 375px widths, running the scenarios above, including with the API stopped.
- Later Testing Library tests: active link per route, the menu open/close (Esc, outside click, link), and the fallback brand when `useProfile` errors.
