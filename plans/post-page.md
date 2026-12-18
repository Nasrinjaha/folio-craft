# Post page (/posts/:slug)

## Context
Home, Blog and About all link to `/posts/:slug`, but it still falls through to NotFoundPage. This adds the reading page for both blog posts and journal stories: header, 21:9 cover, block-rendered body, subscribe band (`source: POST`), "Keep reading" with 3 related posts, a proper 404 for missing or draft posts, and title, description and Open Graph tags. It uses the existing public API only (no server work).

## Goal
Visitors read a single post or story, then subscribe or move on to related posts.

## Docs referenced
- docs/architecture.md: page in `pages/`, feature components in `components/post/`, hooks in `hooks/`, helpers in `lib/`.
- docs/database.md: `PostBlock` types: `P`, `H2`, `PRE`, `QUOTE` have required `content`; `IMAGE` has a `mediaId` and an optional caption in `content`. `Media` has `secureUrl`, `width`, `height` and `altText`. The seed has no images, so covers show the placeholder.
- docs/api.md: `GET /api/v1/posts/:slug` → `PostDetail` (card fields + `blocks` in order); missing **or draft** → `404 POST_NOT_FOUND`; a bad slug → `400`. `GET /api/v1/posts/:slug/related` → up to 3 `PostCard`s of the same type.
- docs/ui.md: Post page = reading column (header 720px, body 680px), 21:9 cover, rendered blocks, subscribe band (`POST`), "Keep reading" grid of 3; prose and code styles **TBD**. BlogCard / StoryCard / Badge specs; alt text from `Media.altText`; one `h1`.
- docs/security.md#escaping-user-generated-content: blocks rendered as JSX text, never `dangerouslySetInnerHTML`; `PRE` as text in `<pre><code>`; CSP must allow `res.cloudinary.com`.
- docs/coding-standards.md + vercel-react-best-practices: post and related requests start together (`async-parallel`); route lazy-loaded; `rendering-conditional-render`.

## Database / Shared / Server
None. Reuses `PostDetail`, `PostBlockItem`, `PostCard`.

## Client
| File | Create / Change | What |
| ---- | --------------- | ---- |
| client/src/lib/images.ts | Create | `cloudinaryUrl(url, width)`: only for `https://res.cloudinary.com/.../image/upload/...` URLs, inserts `f_auto,q_auto,c_limit,w_<width>` after `/upload/`; any other URL is returned unchanged. `cloudinarySrcSet(url, widths)` builds a `srcSet`. |
| client/src/lib/normalize.ts | Change | `normalizePostDetail(data)`: card fields via the existing `post()` helper (null if unusable). Blocks: drops unknown types, text blocks with empty `content`, and `IMAGE` blocks without media. |
| client/src/hooks/queries.ts | Change | `usePost(slug)` key `['post', slug]`; null data → throws `ApiError(404, 'POST_NOT_FOUND')`. `useRelatedPosts(slug)` key `['post', slug, 'related']` (`normalizePosts`). Both get `enabled: isValidSlug(slug)`. |
| client/src/components/post/block-renderer.tsx | Create | **One `BlockRenderer({ block })`**, an exhaustive `switch` on `blockType`. `P` → `<p>`. `H2` → `<h2>`. `PRE` → `<pre><code>{content}</code></pre>` (scrolls sideways, mono, `bg-ink-900 text-white`). `QUOTE` → `<blockquote>` (primary-400 left rule). `IMAGE` → `<figure>` with `<img>` (`width`/`height`, `altText`, `loading="lazy"`, `decoding="async"`, Cloudinary `srcSet` 680/1360) and an optional `<figcaption>`. Text only as JSX children, so React escapes it. Provisional prose styles. |
| client/src/components/post/post-header.tsx | Create | Max 720px. Back button (ghost, `arrow-left`): "All posts" → `/blog` for `BLOG`, "Back to journal" → `/about#journal` for `JOURNAL`. Category Badge (sky); location with `map-pin` (journal only); mono "date · read time"; `h1` title; excerpt. |
| client/src/components/post/post-cover.tsx | Create | `aspect-[21/9] rounded-2xl overflow-hidden`. `<img>` with `cloudinaryUrl` (1440w) + `srcSet` 720/1080/1440/2160, `sizes`, `width`/`height`, `altText`, `loading="lazy"`, `decoding="async"`, `object-cover`. No cover → `GRADIENT_FILLS[id % 3]` placeholder (`aria-hidden`). |
| client/src/components/post/keep-reading.tsx | Create | SectionTitle "Keep **reading**" + grid (auto-fill, min 300px) of up to 3 related posts: BlogCard for `BLOG`, StoryCard for `JOURNAL`. Hidden when there are none. Shows a section ErrorState + retry on failure and `StoryGridSkeleton` while loading. |
| client/src/components/post/post-skeleton.tsx | Create | Header, cover and paragraph blocks (same `Busy` pattern). |
| client/src/pages/post-page.tsx | Create | `useParams().slug`; `usePost` + `useRelatedPosts` start together. **Not found** (`POST_NOT_FOUND` or a malformed slug) → `PostNotFound`: `h1` "Post not found" + "This post doesn't exist or isn't published." + "All posts" / "Back to home" buttons, `<title>Post not found</title>`, `<meta name="robots" content="noindex">`. **Other error** → page ErrorState + retry. **Success** → header, cover, `<article>` body (`blocks.map` → `BlockRenderer`), `NewsletterBand source="POST"` ("Enjoyed this? Get the **next one**"), `KeepReading`. **Head (React 19 hoisting):** `<title>{title}</title>`, `meta description` = excerpt, `og:type=article`, `og:title`, `og:description`, `og:url` (`location.origin + pathname`), `og:image` (cover at 1200w, only when there is a cover), `article:published_time`, `twitter:card` (`summary_large_image` / `summary`). Scrolls to the top when the slug changes (Keep reading links). |
| client/src/routes.tsx | Change | Add `/posts/:slug`, lazy-loaded, with `ErrorBoundary: RouteError`. |
| client/src/pages/not-found-page.tsx | Change | Update the comment (no pages left to stand in for). |
| docs/ui.md | Change | Post page row: built files, BlockRenderer mapping, provisional prose/code/quote/figure styles, the cover's srcset widths, the 404 view, head tags. Drop the `/posts/:slug` NotFoundPage note. |

## Open questions
- **Cover loading:** you asked for lazy loading on the cover. The cover is usually the largest thing above the fold, and lazy loading it delays the main image (LCP). **Recommendation:** load the cover eagerly with `fetchPriority="high"`, and lazy-load the body images and Keep reading images. I'll build it that way unless you say otherwise.
- **Open Graph in a SPA:** tags are set client-side by React 19. Browsers and JS-running crawlers see them, but most link-preview bots (Slack, Facebook, X) don't run JS. Real previews need server rendering or prerendering, which is out of scope. Noted in ui.md.
- **Cloudinary transforms** are only applied to `res.cloudinary.com` upload URLs; other URLs pass through unchanged. The cards on other pages are not changed here.
- The Home, Blog and About changes are still uncommitted in this working tree.

## QA Scenarios
1. **Happy path (blog):** open `/posts/shipping-a-portfolio-with-pern` → "All posts" back link to `/blog`, Engineering badge, "Nov 28, 2026 · 8 min read", `h1` title, excerpt, gradient cover, body blocks in order, newsletter band, Keep reading with up to 3 blog cards.
2. **Journal:** open `/posts/a-week-in-kyoto` → "Back to journal" link to `/about#journal`, Travel badge, "Kyoto, Japan" location, StoryCards in Keep reading.
3. **Blocks are safe:** a `P` block containing `<script>alert(1)</script>` shows as literal text. A `PRE` block keeps its whitespace and shows tags as text. An `IMAGE` block renders `<figure>` with `width`, `height`, `alt` from `altText` and a caption when given.
4. **404 / role boundary:** the seeded **journal draft's** slug and `/posts/does-not-exist` → "Post not found" with `noindex`, no crash. `/posts/Bad_Slug!` → the same view, no request sent.
5. **Head tags:** on a post, `document.title` = post title; `meta[name=description]` = excerpt; `og:title`, `og:description`, `og:type=article`, `og:url` are present; `og:image` only when there is a cover.
6. **Loading / error:** slow API → skeleton. API down → page ErrorState with Try again; Keep reading failing alone shows its own retry while the post still renders. Clicking a Keep reading card loads the new post at the top of the page.

## Verification
`npm run typecheck`, `npm run lint`, `npm test -w client`. Then with the dev servers running, walk through QA 1–6 (use `curl localhost:5173/api/v1/posts/<slug>` to find slugs; the draft's slug comes from the seed file).
