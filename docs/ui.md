# UI

The UI is built with React, shadcn/ui and Tailwind CSS v4. It follows the "Cotton Candy" portfolio design system (the **Periwinkle** palette): a bento-card grid, big confident headings and lots of whitespace, in deep periwinkle, soft lavender and warm cream on a cool off-white page, with navy for text and dark surfaces. The content (writing, projects and photos) comes first, not the chrome.

The source of truth is the design-system project (`design-system.md`, `ui.md`, its `tokens/*.css` and `components/` React source). This doc records its decisions, translated to this project's stack (Tailwind v4 config in CSS, shadcn variables). Anything the design doesn't define is marked **TBD**; don't invent values for it. Where this doc departs from the design on purpose, it says so under **Deviation**.

See [architecture.md](architecture.md) for the client folder layout and [database.md](database.md) for the data behind these screens.

## Component conventions

### Layers

| Layer              | Location                     | Rule                                                                                                      |
| ------------------ | ---------------------------- | --------------------------------------------------------------------------------------------------------- |
| shadcn primitives  | `src/components/ui`          | Button, Badge, Input, Card, Sheet, Dialog, Table, Form, Tabs, DropdownMenu, Toast. Restyled only through tokens, never edited per page. |
| Feature components | `src/components/<area>`      | Compose the primitives. One per design component (see below).                                             |
| Admin components   | `src/components/admin`       | Admin only. Never imported by public pages.                                                               |
| Pages              | `src/pages`                  | Arrange feature components and fetch data. No raw styling beyond layout.                                  |

### Feature components by area

Each component in the design maps to a feature component built on shadcn. Their specs are in [Components](#components).

| Area         | Components                                                                                     |
| ------------ | ---------------------------------------------------------------------------------------------- |
| `core`       | Button, IconButton, Badge, FilterPill, Icon                                                    |
| `forms`      | Input, NewsletterForm                                                                          |
| `content`    | SectionTitle, BentoCard, SkillTile, TimelineItem                                               |
| `blog`       | BlogCard (technical posts), StoryCard (journal), FeaturedCarousel                              |
| `navigation` | SiteNav, SiteFooter                                                                            |

### Naming

- Files are kebab-case: `bento-card.tsx`, `filter-pill.tsx`.
- Components and their prop types are PascalCase: `BentoCard`, `BentoCardProps`.
- A feature component wrapping a primitive of the same name (e.g. `core/Button` over `ui/button`) imports the primitive under an alias so the two never clash.

### Props pattern

Visual options go through three props, each a small string union:

- `variant`: the kind of thing, e.g. Button `primary | dark | soft | secondary | ghost`.
- `size`: `sm | md | lg`.
- `tone`: the colour family, e.g. Badge `sky | blue | steel | ink | glass | outline`, BentoCard `white | sky | blue | steel | wash | ink`.

Variants are defined in one place per component (with `cva`, as shadcn does) and map only to tokens. Pages pass these props; they don't pass `className` to change colour, type or spacing.

The `sky | blue | steel` tone names are the design's legacy names: `sky` renders lavender, `blue` renders primary, `steel` renders accent. They match the `Tone` enum stored on Skill and Service (`SKY`, `BLUE`, `STEEL`; see [database.md](database.md#owner-and-profile)), so a stored tone is passed straight through, lower-cased.

### Where the components live

The feature components are built (`client/src/components/{core,content,blog,forms}`, one kebab-case file each, with its `XProps` type exported). Shared pieces:

- `src/lib/utils.ts`: `cn`, configured with this theme's custom keys, so `text-h1` counts as a font size and `shadow-primary` as a shadow. Without that, merging would drop a `text-white` next to `text-h1`.
- `src/lib/focus.ts`: `focusRing` / `focusRingInverse`, the focus classes from [Focus](#focus). It adds `outline-solid` because primitives set `outline-none`, and `ring-0` to turn off the primitives' own ring.
- `src/hooks/use-prefers-reduced-motion.ts`: used by the carousel to stop autoplay.

Numeric size props are typed unions that map to theme classes, never inline styles: IconButton `size` is `32 | 40 | 48 | 56`, and BentoCard `padding` is `16 | 24 | 32 | 40`.

### Stored icon names

Skill, Service and ProfileFact store a Lucide icon name (`atom`, `layout`, `map-pin`). `src/lib/icon-registry.ts` maps an allowed list of 34 names to components (`iconFor(name)`), so only those icons are bundled; an unknown name shows the `sparkles` fallback. The names themselves are `ICON_NAMES` in `shared/src/icons.ts`, so the API rejects any other name; the admin icon picker (`admin/components/profile/icon-picker.tsx`) offers only those. Adding an icon means adding it to both lists.

### Not-found page

`pages/not-found-page.tsx` (**provisional**) answers every path that matches no route: a SectionTitle "Page not found" and a "Back to home" Button.

### Dev component gallery

`/dev/components` (`src/pages/dev/components-page.tsx`) shows every component with each variant, size, tone and state, for visual checks against the original design (`reference/Portfolio Site (standalone).html`). `main.tsx` loads it with `React.lazy` only when `import.meta.env.DEV` is true, so production builds don't contain it. Add each new component or variant to it.

### Variant or new component?

- **Add a variant** when the element has the same structure and behaviour and only its look changes (a dark Button, a small Badge, an ink BentoCard).
- **Add a component** when the structure, content or behaviour differs (StoryCard vs BlogCard), or when a variant would need props that only it uses.

## Shared state rules

| State              | Rule |
| ------------------ | ---- |
| Hover              | Colour/background shift (`duration-fast`) plus a small lift. Shadow changes use `duration-base`. |
| Press              | `scale-[.98]` on buttons. |
| Focus              | `focus-visible:shadow-focus` plus a 2px `primary-400` outline (see [Focus](#focus)). Inputs also switch to a `primary-400` border. |
| Disabled           | `opacity-45 cursor-not-allowed`, no hover or press effects. |
| Loading / skeleton | **Provisional** (built for Home, not designed): `ui/skeleton` blocks in `bg-ink-100`, shaped like the section they replace (`components/home/home-skeletons.tsx`), pulsing (no motion under reduced motion), inside an `aria-busy` container with an sr-only "Loading…" label. |
| Empty              | **Home** keeps its full layout with or without data: a card with no data keeps its title and shows a muted **EmptyNote** (`components/content/empty-note.tsx`, **provisional**, "Nothing to show yet."); the hero falls back to "Hi there" and a generic tagline. Other public pages: sections with no data are **hidden**. Designed empty states are **TBD**. Admin empty states are in [admin.md](admin.md). |
| Error              | Input field errors are defined below. Load failures use **ErrorState** (`components/content/error-state.tsx`, **provisional**): a white card with `role="alert"`, a short friendly heading, an optional line of help, and a secondary sm "Try again" Button (`rotate-cw`). `size="page"` when the whole page can't load, `section` otherwise. A failing section never blanks the rest of the page. On **Home**, load failures don't show per-section ErrorStates: the sections show their empty fallback and one slim **LoadNotice** (`components/home/load-notice.tsx`, provisional) at the top retries the failed requests; a missing profile (`PROFILE_NOT_FOUND`) shows no notice. A render crash is caught by the route `ErrorBoundary` (`components/content/route-error.tsx`): a page-size ErrorState with a Reload button. A retry in flight shows the section's skeleton again. Messages per [errors-and-validation.md](errors-and-validation.md). |

## Components

Class names below use the Tailwind theme in [Tokens](#tokens). Icons are Lucide (`lucide-react`), stroke 1.75, round caps and joins, always `aria-hidden`. Text is never replaced by an emoji.

### Core

#### Button

Props: `variant`, `size`, `iconLeft`, `iconRight`, `arrow`, `disabled`, `fullWidth`, `type`, `href`, `surface`.

- `href` renders a link styled as the button (it stays a link, not `role="button"`): a router `<Link>` for paths such as `/blog`, an `<a rel="noopener noreferrer">` for `http(s)` and `mailto` URLs. Pass only URLs from `lib/links.ts`.
- `surface="dark"` switches the focus outline to `lavender-300` for buttons on dark backgrounds (see [Focus](#focus)).

| Size         | Height      | Padding-x   | Font | Icon |
| ------------ | ----------- | ----------- | ---- | ---- |
| sm           | 40 `h-10`   | 16 `px-4`   | 14   | 17   |
| md (default) | 48 `h-12`   | 24 `px-6`   | 15   | 18   |
| lg           | 56 `h-14`   | 32 `px-8`   | 16   | 19   |

| Variant           | Background     | Text         | Border           | Hover bg                       | Hover shadow     |
| ----------------- | -------------- | ------------ | ---------------- | ------------------------------ | ---------------- |
| primary (default) | `primary-400`  | white        | `primary-400`    | `primary-500`                  | `shadow-primary` |
| dark              | `accent-800`   | white        | `accent-800`     | `accent-900`                   | `shadow-md`      |
| soft              | `lavender-100` | `accent-800` | `lavender-100`   | `lavender-200`                 | none             |
| secondary         | white          | `ink-900`    | `border-default` | `ink-50`, border `ink-300`     | `shadow-sm`      |
| ghost             | transparent    | `ink-900`    | transparent      | `lavender-50`                  | none             |

- Base: `inline-flex items-center justify-center gap-2 rounded-md font-semibold tracking-[-0.005em] whitespace-nowrap`.
- Hover: `-translate-y-px`. Active: `scale-[.98]`.
- `arrow` adds a trailing `arrow-right` icon that moves 3px right on hover. `fullWidth` gives `flex w-full`.
- Loading state: **TBD**.

```tsx
<button className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-primary-400 bg-primary-400 px-6 text-[15px] font-semibold text-white transition duration-fast ease-out-soft hover:-translate-y-px hover:bg-primary-500 hover:shadow-primary active:scale-[.98] focus-visible:shadow-focus focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0">
  Read the blog
</button>
```

#### IconButton

Props: `icon`, `label` (required; used as `aria-label` and `title`), `variant`, `size` (`32 | 40 | 48 | 56`, default 40), `disabled`.

A square button, `rounded-md`. The icon is 45% of the button size.

| Variant           | Background                          | Icon         | Border           | Hover bg       |
| ----------------- | ----------------------------------- | ------------ | ---------------- | -------------- |
| outline (default) | white                               | `ink-900`    | `border-default` | `ink-50`       |
| primary           | `primary-400`                       | white        | `primary-400`    | `primary-500`  |
| solid             | `accent-800`                        | white        | `accent-800`     | `accent-900`   |
| soft              | `lavender-100`                      | `accent-800` | `lavender-100`   | `lavender-200` |
| glass             | `white/72` + `backdrop-blur-glass`  | `ink-900`    | `white/90`       | white          |

Hover: `-translate-y-px shadow-sm`. Disabled: same as Button.

#### Badge

Props: `tone`, `size`. Pill shape, `font-semibold whitespace-nowrap`, 1px border (transparent unless `outline`). Not interactive, so it has no states.

| Size         | Height | Padding-x | Font |
| ------------ | ------ | --------- | ---- |
| sm           | 24     | 8         | 12   |
| md (default) | 28     | 12        | 13   |

| Tone          | Background                           | Text          |
| ------------- | ------------------------------------ | ------------- |
| sky (default) | `lavender-100`                       | `accent-800`  |
| blue          | `primary-100`                        | `primary-700` |
| steel         | `accent-100`                         | `accent-800`  |
| ink           | `accent-900`                         | white         |
| glass         | `white/85` + `backdrop-blur-[8px]`   | `ink-900`     |
| outline       | white, border `border-default`       | `ink-700`     |

Admin status badges reuse these tones: Draft = `outline`, Published = `steel`.

#### FilterPill

Props: `active`, `count`, `onClick`. Renders `<button aria-pressed={active}>`. Size: `h-10 px-4 rounded-full gap-2 text-sm`. Wrap a row of pills in `FilterPillGroup` (required `label`), which renders the labelled `role="group"`.

| State   | Background   | Text      | Border           | Weight |
| ------- | ------------ | --------- | ---------------- | ------ |
| Default | white        | `ink-700` | `border-default` | 500    |
| Hover   | `ink-50`     | `ink-700` | `ink-300`        | 500    |
| Active  | `accent-600` | white     | `accent-600`     | 600    |

`count` shows after the label in `font-mono text-xs opacity-70`. Transition: all properties, `duration-fast`. Counts come from the API (`GET /api/v1/categories`); "All" means no filter and is not a category.

#### Icon

Props: `icon` (a Lucide component, e.g. `ArrowRight`), `size` (default 20), `strokeWidth` (default 1.75), `color` (default `currentColor`). Always `aria-hidden="true"`; the parent element provides the label.

**Deviation:** the design passes a kebab-case `name`. Looking icons up by name would bundle every Lucide icon or load each one async, so `Icon` takes the component and only the icons in use are bundled.

### Forms

#### Input

Props: `label`, `placeholder`, `type`, `icon`, `error`, `hint`, `multiline`, `rows` (default 4).

- Structure: a `<label>` (flex column, `gap-2`) holding the label text (`text-sm font-semibold text-ink-700`), the field box, then the hint or error text (`text-[13px]`).
- Field box: `min-h-12 rounded-md bg-white px-4 border gap-2`. Multiline adds `py-3 items-start resize-y`.
- Input text: 15px, `ink-900`, leading 1.5. Leading icon: 18px, `ink-400` (decorative, so the low contrast is allowed).

| State    | Border           | Shadow                        | Helper text                       |
| -------- | ---------------- | ----------------------------- | --------------------------------- |
| Default  | `border-default` | none                          | hint in `text-muted-foreground`   |
| Focus    | `primary-400`    | `shadow-focus`                |                                   |
| Error    | `error`          | focus shadow still applies    | message in `text-error`           |
| Disabled | **TBD**          |                               |                                   |

Field errors come from the API's `400 VALIDATION_ERROR` details or the shared Zod schema (see [errors-and-validation.md](errors-and-validation.md#rendering-validation-errors-on-the-client)).

#### NewsletterForm

Props: `label`, `placeholder`, `buttonLabel` (default "Subscribe"), `inverse`, `source` (`BLOG | POST | ABOUT`, sent to the API), `onSubmit`.

- `<form>`: `max-w-[440px]`, flex column, `gap-2`.
- Optional label: `text-sm font-medium text-muted-foreground`; `white/80` when `inverse`.
- Field row: `h-14 rounded-lg bg-white border border-default shadow-sm`, padding `6px 6px 6px 16px`, holding a `mail` icon, the email input and the submit button.
- Submit button: `h-11 px-4 rounded-[10px] text-sm font-semibold text-white` with a 16px `send` icon.

| State          | Field                            | Submit button |
| -------------- | -------------------------------- | ------------- |
| Default        | `border-default` + `shadow-sm`   | `primary-400` |
| Focus          | `primary-400` + `shadow-focus`   |               |
| Button hover   |                                  | `primary-500` |
| Success        |                                  | `accent-600`, label "Subscribed" with a `check` icon. Resets when the user edits the input. |
| Invalid        | Blocked by the shared email schema (`subscribeBodySchema.shape.email`); the input gets `aria-invalid`. Message: **provisional**, as for API error. | |
| Loading        | **Provisional:** submit disabled (still focusable), label "Subscribing…", form `aria-busy`. No other visual change. | |
| API error      | **Provisional:** the rejected `onSubmit`'s message (or "Something went wrong. Please try again.") in one 13px line under the field, `role="alert"`: `text-error` (4.86:1 on white), or `white/82` when `inverse` (error red is 3.26:1 on navy). | |

The provisional states use existing tokens until the design covers them. `onSubmit(input: SubscribeInput) => Promise<void>` is a prop; the API call is wired up when the pages are built.

It posts to `POST /api/v1/subscribers` (see [api.md](api.md#public-routes)). The API answers `200` whether or not the email was already subscribed, so success is shown either way.

### Content

#### SectionTitle

Props: `eyebrow`, `before`, `accent`, `after`, `description`, `as` (default `h2`), `size` (`hero | display | h1 | h2 | h3`, default `h1`), `inverse`, `align` (`left | center`). Flex column, `gap-4`.

- **Eyebrow:** pill, `h-8 px-3 text-[13px] font-semibold`, starting with a 6px `primary-400` dot. Light: `bg-lavender-100 text-accent-800`. Inverse: `bg-white/10 text-lavender-300`.
- **Heading:** `font-bold tracking-tight`, leading 1 for the hero size and 1.1 otherwise. `ink-900`, or white when inverse.
- **Accent phrase:** light is `text-accent-600` with a lavender-200 highlighter band across 66–92% of the line height; inverse is `text-lavender-300` with no band. One accent phrase per heading.

  ```css
  background-image: linear-gradient(transparent 66%, #E6DFF3 66%, #E6DFF3 92%, transparent 92%);
  ```

- **Description:** `max-w-[560px] text-[17px] leading-[1.6] text-muted-foreground`; inverse uses `white/82`.

#### BentoCard

Props: `title`, `tone`, `icon`, `action`, `padding` (`16 | 24 | 32 | 40`, default 32), `interactive`. There's no `onClick`: a `<section>` isn't keyboard-focusable, so a clickable card puts a real link inside (see [Accessibility](#accessibility)).

- Base: `<section>`, `rounded-xl`, flex column, `gap-6`, `overflow-hidden`.
- Header row (`justify-between gap-4`): title (`text-[22px] font-bold tracking-snug`), then either `action` or a 40px `rounded-md` icon chip with a 20px icon.

| Tone            | Background                  | Border / shadow                 | Icon chip                               |
| --------------- | --------------------------- | ------------------------------- | --------------------------------------- |
| white (default) | white                       | `border-subtle` + `shadow-sm`   | `lavender-100` bg, `accent-600` icon    |
| sky             | `lavender-100`              | none                            | white bg, `accent-600` icon             |
| blue            | `primary-100`               | none                            | white bg, `accent-600` icon             |
| steel           | `accent-100`                | none                            | white bg, `accent-600` icon             |
| wash            | `ink-50`                    | none                            | white bg, `accent-600` icon             |
| ink             | `accent-900`, white text    | none                            | `white/10` bg, `lavender-300` icon      |

Interactive hover: `-translate-y-1 shadow-md` (`duration-base`). At most one tinted tile per row. Admin stat cards are BentoCards too.

#### SkillTile

Props: `icon`, `label`, `tone` (`sky | blue | steel | white`).

- An 80px-wide column. Icon box: 56px, `rounded-md`, 24px icon in `accent-800`; the `white` tone adds a `border-subtle` border.
- Label: `text-[13px] font-medium text-ink-700`, centred.
- Hover: `-translate-y-0.5 shadow-sm`. Display-only, so no focus state.

#### TimelineItem

Props: `role`, `org`, `dates`, `description`, `current`, `last`. Grid: `grid-cols-[16px_1fr] gap-x-4`.

- **Node:** 12px circle with a 2px `primary-400` border. When `current`: filled `primary-400` with a 4px `primary-100` ring.
- **Connector:** a 2px `ink-100` line below the node, hidden when `last`.
- **Content:** bottom padding 24px (0 on the last item). Role 16px bold `ink-900`. Meta line: `org` (semibold `ink-700`) · `dates` (mono 13px). Description 14px, leading 1.6, `ink-500`.

Data comes from Experience, ordered current first, then by start year descending.

### Blog

#### BlogCard (technical posts)

Props: `title`, `excerpt`, `date`, `category`, `image`, `tone` (index into the fallback fills), `readTime`, `href`.

- `<article>`: `p-4 rounded-xl bg-white border border-subtle shadow-xs`, flex column, `gap-4`.
- Top row: a 112px square thumbnail (`rounded-lg`, `object-cover`) with the category Badge (sky, sm) on the right.
- Meta: `font-mono text-xs text-ink-500`, "date · readTime". Title: 18px bold, leading 1.35, tracking −0.01em. Excerpt: 14px `ink-500`, clamped to 2 lines.
- No image: the thumbnail is filled with one of `lavender-300`, `accent-400`, `primary-400`, `lavender-200`, `accent-300`, `primary-200`.

| State | Change |
| ----- | ------ |
| Hover | `-translate-y-1 shadow-md`, title turns `accent-800`, image `scale-105` (`duration-slow`) |
| Focus | Via the stretched title link (see [Accessibility](#accessibility)); the card shows the same lift as hover |

#### StoryCard (journal: travel, daily life, stories)

Props: `title`, `excerpt`, `date`, `kind`, `location`, `image`, `tone`, `readTime`, `href`.

- `<article>`: `p-2 rounded-xl bg-white border border-subtle shadow-xs`.
- Media: `aspect-[4/3] rounded-lg`, with the `kind` Badge (glass, sm) absolutely at top-left (12px inset).
- Body (`pt-4 px-3 pb-3`, `gap-2`): meta row with a `map-pin` icon + location (`accent-600` semibold 13px) · date (mono 12px); title 19px bold, leading 1.3; excerpt clamped to 2 lines; footer "Read story →" (`primary-700` semibold 14px) with the read time right-aligned.
- Read time is `ink-500` 13px. **Deviation:** the design uses `ink-400` (3.18:1), which fails AA for text this size.
- No image: one of three gradient fills (lavender-200 → primary-400, accent-200 → accent-600, primary-100 → lavender-300).

Hover: lift + `shadow-md`, image `scale-105`, arrow moves 3px right.

#### FeaturedCarousel

Props: `posts[]` (`title`, `excerpt`, `category`, `date`, `image`, `slug`), `autoPlay` (ms, default 6000, `0` disables), `onOpen`.

- **Track:** `overflow-hidden rounded-xl`; slides translate along X (`duration-slow`).
- **Slide:** two-column auto-fit grid (`minmax(min(100%,300px),1fr)`), `gap-8`, padding `clamp(16px,3vw,32px)`. Backgrounds cycle `lavender-100` → `accent-100` → `primary-100`.
  - Text column: "Featured" (ink, sm) + category (outline, sm) badges; title `clamp(24px,3vw,32px)` bold `tracking-tight`; excerpt 16px `ink-700`, max 440px; footer "Read article ↗" in `primary-700`, then the date in mono.
  - Art column: `rounded-lg`, min height `clamp(200px,24vw,280px)`.
- **Controls** (16px below the track): dots on the left (8px-high `ink-200` pills; the active dot is 32px wide `accent-600`, width animated); Previous (outline IconButton) and Next (primary IconButton) on the right.

| State            | Behaviour |
| ---------------- | --------- |
| Autoplay         | Advances every `autoPlay` ms and loops. Off under `prefers-reduced-motion`. |
| Hover / focus    | Autoplay pauses |
| 0 posts          | Renders nothing. A designed empty state is **TBD**. |
| 1 post           | No autoplay. Hiding the controls is **TBD**. |
| Keyboard / swipe | Arrow keys move between slides (see [Accessibility](#accessibility)). Swipe is **TBD**. |

Posts come from `GET /api/v1/posts?type=BLOG&featured=true`.

### Navigation

#### SiteNav

Props: `name`, `initials`, `role`, `links[] {href, label}`, `active`, `cta` (default "Let's talk"), `onCta`, `inverse`. The collapse point is the `nav` breakpoint (801px).

- **Bar:** `rounded-xl`, padding `8px 8px 8px 12px`, `backdrop-blur-glass`, `justify-between gap-4`. Light: `bg-white/82 border-subtle shadow-sm`. Inverse: `bg-navy/40 border-white/14`, no shadow.
- **Brand:** a 40px `rounded-md` `primary-400` square with the initials (white, 800, 14px), then the name (16px bold) and optional role (13px muted). There is no logo; don't invent one. Name, initials and role come from SiteOwner.
- **Links:** `px-4 py-2 rounded-md text-sm`, `gap-1` between links. Real `href`s, with `aria-current="page"` on the active one.

| Link state | Light                                     | Inverse        |
| ---------- | ----------------------------------------- | -------------- |
| Default    | `ink-700`, 500                            | white          |
| Hover      | `bg-ink-50`                               | `bg-white/8`   |
| Active     | `bg-lavender-100 text-accent-800`, 600    | `bg-white/16`  |

- **Below `nav`:** the links and CTA hide (`hidden nav:flex`) and a menu IconButton appears (`soft`, or `glass` when inverse), switching between `menu` and `x`.
- **Mobile dropdown:** absolute, 8px below the bar, `p-2 rounded-xl bg-white border-subtle shadow-lg z-20 animate-fade-up`. Full-width link rows (`px-4 py-3`, 16px), then a full-width primary CTA. Choosing a link closes it (even the current page); so do Esc (focus returns to the menu button), an outside click and any route change. It's a disclosure (`aria-expanded` / `aria-controls`), not a modal, so focus isn't trapped.
- **Sticky:** the layout wraps the nav in a `sticky top-4 z-10` container (`max-w-container px-6 pt-4`), as in the design's app shell.
- **Built:** `components/layout/site-nav.tsx`, light variant only (no page uses `inverse` yet). Name, initials and role come from `useProfile()` through `useSiteOwner()` (`components/layout/site-brand.ts`), the same cached `['profile']` query Home and About use. While it loads, the brand is a skeleton square and bar; with no profile (404, API down) it reads "Home" with a house icon. Links are `SITE_LINKS` (Home `/`, Blog `/blog`, About me `/about`). "Let's talk" links to `/about`, as in the design. On `/posts/:slug` the active link is the post's section (Journal → About me, Blog → Blog), read from the cached `usePost(slug)`, so no extra request; nothing is active until the post has loaded.

#### SiteFooter

Built in `components/layout/site-footer.tsx` from the design's footer: a card (`bg-dark`, `rounded-2xl`, padding `clamp(32px,4vw,48px)`, `mt-[clamp(64px,8vw,96px)]`, `text-white/75`, 14px) holding three groups that wrap:

1. A 48px `primary-400` initials square, the name (18px bold white) and a mono 12px line "© {year} · Built with React & Express".
2. A `<nav aria-label="Footer">` with Home, Blog and About me as white text links (500).
3. The owner's social links (`socialLinkView`) as 40px links in IconButton's `glass` look, with the label as `aria-label`. Handles with no safe URL are left out.

Deviations from the design: `bg-dark` (the dark gradient) instead of flat `steel-900`, and the placeholder RSS icon is dropped because there's no feed. With no profile, the initials, name and socials are hidden; the links and copyright stay.

## Public site layout patterns

### Page shell

```tsx
// Page container
<main className="mx-auto w-full max-w-container px-6">…</main>

// Section rhythm: 64–112px between sections
<section className="py-section">…</section>

// Responsive card grid: auto-fit, no breakpoints
<div className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))]">…</div>
```

- Centred container (max 1200px) with 24px side padding, the sticky SiteNav at the top and the SiteFooter at the bottom.
- **Layout route:** `components/layout/site-layout.tsx`. `SiteLayout` is a pathless route in `routes.tsx` around `/`, `/blog`, `/about` and `/posts/:slug`; it renders `SiteChrome` (skip link → sticky nav → `<div id="content" tabIndex={-1}>` → footer) with `<ScrollRestoration />`, so a new page starts at the top. The catch-all route wraps "Page not found" in `SiteChrome` too. The admin area and `/dev/components` sit outside it. Pages keep their own `<main>` and container. Each child route keeps its own ErrorBoundary, so a page error still shows inside the nav and footer.
- Each route's root uses `animate-fade-up`. Stagger delays are **TBD**.

| Pattern       | Rule |
| ------------- | ---- |
| Section order | Eyebrow → heading with accent → muted description → content → action |
| Bento         | 2 columns on desktop, 1 on mobile, via auto-fit (minimum 440px). Gap 24px. At most one tinted tile per row. |
| Blog grid     | 3 columns at full width via auto-fit (minimum 300px). |
| Journal grid  | Same as the blog grid, with StoryCards. |
| Text measure  | Descriptions max 560px. |

### Pages

| Page / section    | Composition |
| ----------------- | ----------- |
| Home hero         | `bg-hero` plus a soft radial lavender glow, `rounded-2xl`. A "Hi, I'm…" chip (initials circle in `primary-400`, white text) and the hero word "portfolio." in `text-hero` lowercase with a `primary-400` full stop. Built in `components/home/home-hero.tsx`: the chip and hero word together are the page's `h1` ("Hi, I'm {name} — portfolio.", provisional wording), then role, tagline, "Read the blog" (primary, arrow) and "About me" (secondary), and the social links as text pills (GitHub, LinkedIn, Email, @handle) with generic Lucide icons, since Lucide 1.x has no brand icons. **Handwritten name:** under "portfolio." the owner's name in `font-script` (Mynerve, `@fontsource/mynerve`, latin 400 only, `font-display: swap`), a `primary-400` → `primary-700` gradient (`bg-clip-text`, matching the hero word's full stop) with a soft white `drop-shadow` halo, `0.4em` of the hero word so it scales with it, tucked up (`-mt-[0.3em]`), indented `0.85em` and tilted `-rotate-3`. It's `aria-hidden` because the chip already names the owner, and it's hidden when there's no name. **Owner photo** (`profile.photo`, set in admin Profile): no frame, border or radius of its own. It runs to the hero's edges (clipped by the hero's `rounded-2xl`) and fades into `bg-hero` with Tailwind mask utilities. From `lg` (1024px) it's the right column (`1.2fr / 1fr`), full height, min 480px, `mask-l-from-45% mask-b-from-80%`, and the hero word is capped at `clamp(64px,7.5vw,112px)` to fit beside it. Below `lg` it's a band across the top (`clamp(280px,70vw,420px)` tall) fading out at the bottom (`mask-b-from-55%`). `object-cover` focused at 50% 25% (faces sit high), `altText` as alt, Cloudinary srcset 480–1200, loaded eagerly with `fetchPriority="high"` since it's above the fold. With no photo the hero stays one column, as before. |
| Home bento        | BentoCards: About, Skills (SkillTiles), Projects, Experience (TimelineItems), Services, and a contact tile (ink tone). Built in `pages/home-page.tsx` + `components/home/`, in one auto-fit grid (min 440px, gap 24px) where the hero, featured carousel and journal span all columns. Skills is the sky tile; contact is the ink tile. **Provisional:** project rows (a 48px image, or a swatch of the stored hex `color`, then name and type, linked if `url` is safe) and the contact tile text. Data: `GET /api/v1/profile`, `GET /api/v1/posts?featured=true`, `GET /api/v1/posts?type=JOURNAL&limit=3`. |
| Home "From my journal" | SectionTitle + the 3 latest StoryCards. |
| Home featured     | FeaturedCarousel. |
| Blog list hero    | `bg-dark` container, inverse SectionTitle, NewsletterForm (`inverse`, source `BLOG`). Built in `components/blog/blog-hero.tsx`: SectionTitle `as="h1"` (eyebrow "Blog", "Explore the **blog**"), then the newsletter row wired to `POST /api/v1/subscribers` via `hooks/use-subscribe.ts` (429 → "Too many sign-up attempts. Please wait a few minutes and try again."). |
| Blog list         | FilterPill row (All + blog categories) + BlogCard grid. Built in `pages/blog-page.tsx`. "All Posts" is UI-only; the other pills come from `GET /api/v1/categories?section=BLOG` with counts. State is in the URL, `/blog?category=<name>&page=<n>` (`lib/list-params.ts`: a bad page becomes 1, defaults are left out), so links and back/forward work. Grid: auto-fill, min 300px, gap 24px, 12 per page. **Pagination:** numbered page links (`components/content/pagination.tsx`, **provisional**, FilterPill look; `1 … 4 5 6 … 12` past 7 pages; hidden for one page). States: pill and card skeletons (`components/blog/blog-skeletons.tsx`); posts failure → ErrorState with retry; categories failure → only "All Posts"; empty → "No posts in this category yet." with an "All Posts" button; a page past the end → "This page is empty." with a link to page 1. |
| About             | Intro with photo and fact pills, "My story" paragraphs with a quote, journal FilterPills (All / Travel / Daily life / Stories, with counts) + StoryCard grid, newsletter band (source `ABOUT`). Built in `pages/about-page.tsx` + `components/about/` (`about-intro.tsx`, `my-story.tsx`, `about-skeletons.tsx`). Intro: `h1` "Hi, I'm {name}.", intro, fact pills, "Read my journal" (scrolls to and focuses `#journal`; smooth unless reduced motion) and "Résumé" (only for an http(s) `resumeUrl`). Photo `aspect-[4/5] rounded-2xl` with `altText`, or a gradient placeholder with the initials; a glass "Latest trip · {latestTrip}" Badge when set. "My story" is hidden with no paragraphs and no quote. Journal: "All" + JOURNAL kinds with counts, StoryCards 9 per page with numbered Pagination; state in the URL `?category=<kind>&page=<n>` (`lib/list-params.ts`, shared with Blog). Newsletter band: `components/content/newsletter-band.tsx`. **Provisional:** fact pill chips, the quote figure (lavender-100 panel, primary-400 left rule), the photo placeholder, the trip badge and the band layout and copy. States: intro/story skeletons; profile failure → page ErrorState ("This page isn't set up yet" for `PROFILE_NOT_FOUND`) while the journal and band still render; journal states as on Blog ("No stories in this category yet."). |
| Post / story page | A narrow reading column (header 720px, body 680px), a 21:9 cover image, the rendered blocks (`P`, `H2`, `PRE`, `QUOTE`, `MD`, `IMAGE`), a subscribe band (source `POST`), then a "Keep reading" grid of 3. Prose and code block styles are **TBD**. Built in `pages/post-page.tsx` + `components/post/`: `post-header.tsx` (back link "All posts" → `/blog` or "Back to journal" → `/about#journal`, sky category Badge, journal location, mono date · read time, `h1`, excerpt), `post-cover.tsx` (21:9; Cloudinary `f_auto,q_auto,c_limit,w_<n>` via `lib/images.ts`, srcset 720/1080/1440/2160, loaded eagerly with `fetchPriority="high"` because it's the LCP element; no cover → gradient placeholder), `block-renderer.tsx` (one BlockRenderer: `P` → `<p>`, `H2` → `<h2>`, `PRE` → `<pre><code>`, `QUOTE` → `<blockquote>`, `MD` → `markdown-block.tsx` (`react-markdown` + `remark-gfm`, lazy-loaded so only posts with a Markdown block download it; plain text with kept line breaks while it loads; `#`–`###` inside it render as `<h3>`, then `h4`–`h6`; lists, tables, inline code, fenced code styled like `PRE`, quotes like `QUOTE`; shared prose link and inline-code classes in `prose-styles.ts`), `IMAGE` → `<figure>` with a lazy `<img>` (width, height, `altText`, srcset 680/1360) and optional `<figcaption>`; text is JSX only, never HTML), `keep-reading.tsx` (BlogCard or StoryCard by `postType`; hidden when empty). **Provisional:** prose, code, quote, Markdown and figure styles. Missing or draft post (`404 POST_NOT_FOUND`) or a malformed slug → "Post not found" view with `noindex`. Head: title, description (excerpt), `og:type/title/description/url`, `og:image` (1200w) only with a cover, `article:published_time`, `twitter:card`. These are set client-side, so link-preview bots that don't run JS won't see them; real previews need prerendering (**TBD**). |
| Footer            | See [SiteFooter](#sitefooter). |

### Images

Images come from Cloudinary. Alt text always comes from `Media.altText`; a card image that repeats the title may use `alt=""`.

| Use                   | Aspect ratio | Size |
| --------------------- | ------------ | ---- |
| Post cover            | 21:9         | TBD  |
| BlogCard thumbnail    | 1:1          | 112px |
| StoryCard media       | 4:3          | TBD  |
| Carousel art          | Fills the column | min height `clamp(200px,24vw,280px)` |
| Project image         | TBD          | TBD  |
| Owner photo           | TBD          | TBD  |
| In-post image block   | TBD          | TBD  |

Lazy-loading and responsive `srcset` rules: **TBD**.

## Admin area layout patterns

The admin area sits behind the secret route (see [database.md](database.md#admin-access)). It reuses the public tokens and components.

- **Password page:** a single centred card with one password field, an error state and a lockout message. Built: `client/src/admin/pages/password-page.tsx`.
- **Admin shell:** a side navigation for Dashboard, Posts, Categories, Media, Profile and Subscribers, with a top bar for the owner's name and logout. Built with a provisional look (`client/src/admin/components/admin-shell.tsx`): a 240px white side nav with the active item as an `accent-600` pill, collapsing to a scrolling row under `md`. Final look **TBD**.
- **Data tables:** shadcn Table (TanStack Table **TBD**) for posts, subscribers and media, with search, FilterPills, status Badges (Draft / Published) and row actions. Built for posts: `client/src/admin/components/posts/posts-table.tsx` (Published = Badge `blue`, Draft = Badge `outline`, both written out), with FilterPills for status and type above it.
- **Forms:** react-hook-form with the same Zod schemas the API uses (`zodResolver`), imported from `shared/src/validators`, built from the Input spec above. Built in the post editor (`client/src/admin/pages/post-editor-page.tsx`): text fields use the project `Input` (`components/forms/input.tsx`, label + hint/error); the category and read-time controls are native `<select>` / `<input type=number>` and the featured flag a native checkbox, all styled to match through `admin/components/posts/field-styles.ts`. The shadcn Form, Select and Switch primitives were **not** added: the project Input already provides labels and inline errors, and native controls keep the admin chunk smaller. The block list reorders with `@dnd-kit/core` + `@dnd-kit/sortable` (drag handle, keyboard sorting) plus up / down buttons; images come from the `MediaPicker`, which can upload to Cloudinary. Paragraph blocks use a Tiptap rich-text field (`admin/components/posts/rich-paragraph-editor.tsx`): the field box of the Input spec with a small toolbar row on top (32px icon buttons, `aria-pressed`, active = `lavender-100`), an inline link-address row, and the same inline styles as the public page. Publicly, a formatted paragraph is rendered by `components/post/rich-text.tsx`: bold `font-semibold text-ink-900`, inline code as a `lavender-100` mono chip, links `primary-600` underlined (`decoration-primary-300`, offset 3px). Provisional, like the other prose styles.
- **Stat cards:** published posts, drafts, journal entries and active subscribers, built on BentoCard.
- **Media library:** a grid with a signed-upload dropzone, upload progress and alt-text editing.
- **Feedback:** toasts for save, publish and delete, and a confirm dialog (over `bg-scrim`) for every delete. Toasts use shadcn **Sonner** (`src/components/ui/sonner.tsx`, light-only, no `next-themes`), mounted once in `client/src/admin/admin-app.tsx` at the **top right**, closing after 8 s with a close button. Call `toast.success(title, { description })` from `sonner`; the success icon uses the `success` token. Built so far: "Image uploaded" (per file) and "Image deleted" on the Media page, where errors stay inline next to what failed; on the Categories page every create, rename and delete shows a toast, `toast.success` or `toast.error` (with the same message also shown inline). On the Posts list and editor every save, publish, unpublish and delete shows a toast (errors as `toast.error` with the server's message; field errors also appear inline). shadcn **Tabs** and **Table** (`src/components/ui/tabs.tsx`, `table.tsx`) are used by the Categories page, restyled with tokens where they're used. Final toast design **TBD**.

## Content rules

- First person and warm ("Hi, I'm…"). The reader is "you".
- Title Case for post and story titles. Sentence case for headings, buttons and labels.
- Excerpts are at most 2 lines. Buttons are 1–3 words.
- Dates in full ("November 2, 2026"). Read time as "6 min". Locations as "City, Country" or "A → B".
- No emoji.
- The owner's name, role, photo and imagery come from the database. "Your Name" / "YN" are design placeholders only.

## Tokens

Components use tokens only, never raw hex values.

### Palette

Colour split: 60% cloud, white and cream surfaces · 30% lavender and periwinkle · 10% deep periwinkle actions.

| Name            | Hex       | Class                               | Use |
| --------------- | --------- | ----------------------------------- | --- |
| Deep periwinkle | `#3E5BA9` | `primary` / `primary-400`           | Primary buttons, active marks, the initials square |
| Periwinkle      | `#ABBEED` | `periwinkle` / `accent-400`         | Highlights, focus halo, art fills |
| Soft lavender   | `#DBD1ED` | `lavender` / `lavender-300`         | Secondary surfaces, accent text on dark |
| Warm cream      | `#EDE8D0` | `cream`                             | Hero gradient start, washes |
| Slate blue      | `#526A91` | `slate-blue` / `accent-600`         | Accent text, active filter pill, carousel dot |
| Navy            | `#1C2233` | `navy` / `ink-900` / `accent-900`   | Headings, dark sections |
| Cloud           | `#F7F8FC` | `cloud` / `ink-50` / `page`         | Page background |
| White           | `#FFFFFF` | `white` / `card`                    | Cards, inputs |

### Colour scales

The design's source tokens use legacy names (`blue-*`, `sky-*`, `steel-*`). In Tailwind they are renamed by role:

| Tailwind scale | Legacy name | Values |
| -------------- | ----------- | ------ |
| `primary`      | blue        | 50 `#EEF1FA`, 100 `#E1E7F7`, 200 `#C7D2F1`, 400 `#3E5BA9` (base), 500 `#334C93` (hover), 700 `#2C4280` (links) |
| `lavender`     | sky         | 50 `#F8F6FC`, 100 `#F0ECF8`, 200 `#E6DFF3`, 300 `#DBD1ED` |
| `accent`       | steel       | 50 `#F4F6FA`, 100 `#E8EDF7`, 200 `#D7E0F6`, 300 `#C2D0F2`, 400 `#ABBEED`, 600 `#526A91`, 800 `#34476A`, 900 `#1C2233` |
| `cream`        | cream       | 50 `#F7F5EA`, 100 `#F2EEDC`, DEFAULT `#EDE8D0` |
| `ink`          | ink         | 50 `#F7F8FC`, 100 `#ECEEF4`, 200 `#DFE2EB`, 300 `#B7BBCB`, 400 `#8A90A5`, 500 `#626982`, 700 `#3D4560`, 800 `#2A3145` (unused), 900 `#1C2233` |
| status         |             | `success` `#2F7D5B`, `warning` `#A97A1F`, `error` `#C2465C`. Status tints for alerts and toasts are **TBD**. |

| Ink step | Use |
| -------- | --- |
| 50       | Page background, hover fill |
| 100      | Subtle borders, timeline line |
| 200      | Default borders, inactive dots |
| 300      | Hover borders |
| 400      | Decorative icons only (never text) |
| 500      | Muted text, meta |
| 700      | Body text |
| 900      | Headings, strong text |

### Semantic roles

| Role                  | Value                    | Class |
| --------------------- | ------------------------ | ----- |
| Page background       | ink-50                   | `bg-page` (also shadcn `bg-background`) |
| Wash                  | cream-50                 | `bg-wash` |
| Tint                  | lavender-50              | `bg-tint` |
| Card surface          | white                    | `bg-card` |
| Inverse surface       | navy                     | `bg-inverse` |
| Text strong           | ink-900                  | `text-ink-900` / `text-foreground` |
| Text body             | ink-700                  | `text-ink-700` (set on `body`) |
| Text muted            | ink-500                  | `text-muted-foreground` |
| Text accent           | slate                    | `text-accent-600` |
| Link                  | primary-700, hover ink-900 + underline | `text-primary-700` |
| Border subtle         | ink-100                  | `border-subtle` |
| Border default        | ink-200                  | `border-default` (also shadcn `border-border`) |
| Action / hover        | primary-400 / primary-500 | `bg-action` / `hover:bg-action-hover` |
| On action             | white                    | `text-on-action` |
| Focus halo            | periwinkle               | `shadow-focus` |
| Selection             | lavender-200 bg, ink-900 text | `selection:bg-lavender-200 selection:text-ink-900` |

**Deviation, naming.** The design's Tailwind config defines colour keys `strong`, `body`, `muted`, `link` and an `accent` text alias. In this project those collide: `text-body` is also the 16px font size (Tailwind v4 uses `--text-*` for font sizes), `muted` and `accent` are shadcn surface colours, and `accent` is also the accent scale. So text colours use the scale steps and shadcn names in the table above, and there is no `--color-strong`, `--color-body`, `--color-muted` or `--color-link`.

### Typography

Fonts: **Plus Jakarta Sans** (display and body, 400–800) and **Geist Mono** (dates, read times, counts, code, 400–500).

**Deviation, loading.** The design loads both from the Google Fonts CDN. Here they are self-hosted with Fontsource (`@fontsource-variable/plus-jakarta-sans` and `@fontsource-variable/geist-mono`, replacing the scaffold's `@fontsource-variable/geist`), so fonts are served first-party: no request to Google, no layout shift from a slow CDN, and nothing to add to the CSP (see [security.md](security.md)).

| Token   | Size                       | Class          | Typical weight / leading / tracking |
| ------- | -------------------------- | -------------- | ----------------------------------- |
| hero    | `clamp(64px, 11vw, 136px)` | `text-hero`    | 800, leading 1, −0.03em (the design's readme says −0.05em; which one is **TBD**) |
| display | `clamp(40px, 5.5vw, 56px)` | `text-display` | 700, leading 1.1, −0.03em |
| h1      | `clamp(32px, 4vw, 40px)`   | `text-h1`      | 700, leading 1.1, −0.03em |
| h2      | 32px                       | `text-h2`      | 700, leading 1.2, −0.015em |
| h3      | 24px                       | `text-h3`      | 700, leading 1.2, −0.015em |
| h4      | 20px                       | `text-h4`      | 700, leading 1.2 |
| body-lg | 18px                       | `text-body-lg` | 400, leading 1.6 |
| body    | 16px                       | `text-body`    | 400, leading 1.5 |
| sm      | 14px                       | `text-sm`      | 400–600 |
| xs      | 12px                       | `text-xs`      | Mono meta (dates, counts) |

- Off-scale component sizes (13, 15, 17, 19, 22px) use arbitrary values such as `text-[15px]`, as in the component specs.
- Weights: `font-normal` 400, `font-medium` 500, `font-semibold` 600, `font-bold` 700, `font-extrabold` 800.
- Line heights: `leading-tight` 1.05, `leading-snug` 1.2, `leading-normal` 1.5, `leading-relaxed` 1.7.
- Tracking: `tracking-tight` −0.03em, `tracking-snug` −0.015em, `tracking-normal` 0, `tracking-wide` 0.06em (eyebrows).
- Base rules: `body` uses `bg-page`, `text-ink-700`, 16px, leading 1.5 and antialiasing. Headings use `text-wrap: balance`; paragraphs use `text-wrap: pretty`.

### Spacing and layout

8px grid. Tailwind's default spacing unit (4px) already matches, so use only these steps:

| Design token | px  | Tailwind step |
| ------------ | --- | ------------- |
| space-half   | 4   | `1` (hairline offsets only) |
| space-1      | 8   | `2` |
| space-2      | 16  | `4` |
| space-3      | 24  | `6` |
| space-4      | 32  | `8` |
| space-5      | 40  | `10` |
| space-6      | 48  | `12` |
| space-8      | 64  | `16` |
| space-10     | 80  | `20` |
| space-12     | 96  | `24` |

| Layout value     | Value                        | Class |
| ---------------- | ---------------------------- | ----- |
| Container max    | 1200px                       | `max-w-container` |
| Gutter           | 24px                         | `px-6` |
| Card / bento gap | 24px                         | `gap-6` |
| Section spacing  | `clamp(64px, 8vw, 112px)`    | `py-section` (the middle value is **TBD**; 8vw until decided) |

### Radius

| Token | px  | Class          | Used for |
| ----- | --- | -------------- | -------- |
| sm    | 8   | `rounded-sm`   | Rarely used |
| md    | 12  | `rounded-md`   | Buttons, inputs, icon buttons, nav links, skill tiles |
| lg    | 16  | `rounded-lg`   | Media, thumbnails, the newsletter field |
| xl    | 24  | `rounded-xl`   | Cards, nav bar, carousel, mobile menu |
| 2xl   | 32  | `rounded-2xl`  | Hero and section containers |
| pill  | 999 | `rounded-full` | Badges, filter pills, eyebrows, carousel dots |

The one exception is the newsletter submit button (`rounded-[10px]`). Borders are 1px everywhere; the timeline node uses 2px.

### Shadows and effects

Shadows are tinted with navy and slate, never pure black.

| Token        | Value | Class |
| ------------ | ----- | ----- |
| xs           | `0 1px 2px rgba(28,34,51,.05)` | `shadow-xs` |
| sm           | `0 1px 2px rgba(28,34,51,.04), 0 4px 12px rgba(28,34,51,.05)` | `shadow-sm` |
| md           | `0 12px 32px -12px rgba(52,71,106,.22), 0 2px 6px rgba(28,34,51,.04)` | `shadow-md` |
| lg           | `0 24px 56px -20px rgba(52,71,106,.28), 0 4px 12px rgba(28,34,51,.05)` | `shadow-lg` |
| primary glow | `0 8px 20px -8px rgba(62,91,169,.55)` | `shadow-primary` |
| focus        | `0 0 0 4px rgba(171,190,237,.55)` | `shadow-focus` |

| Effect        | Value | Class |
| ------------- | ----- | ----- |
| Hero gradient | `linear-gradient(160deg, #EDE8D0 0%, #F7F8FC 48%, #DBD1ED 100%)` | `bg-hero` |
| Dark gradient | `linear-gradient(160deg, #34476A 0%, #1C2233 65%)` | `bg-dark` |
| Overlay scrim | `rgba(28,34,51,.5)` | `bg-scrim` |
| Glass blur    | 16px | `backdrop-blur-glass` |

No other gradients are used. Z-index scale: **TBD** (only the mobile menu sets one, `z-20`).

### Motion

| Token       | Value                         | Class |
| ----------- | ----------------------------- | ----- |
| dur-fast    | 150ms                         | `duration-fast` |
| dur-base    | 240ms                         | `duration-base` |
| dur-slow    | 450ms                         | `duration-slow` |
| ease-out    | `cubic-bezier(.22,1,.36,1)`   | `ease-out-soft` |
| ease-spring | `cubic-bezier(.34,1.56,.64,1)`| `ease-spring` (defined but unused; avoid bounce) |

| Interaction      | Spec |
| ---------------- | ---- |
| Page enter       | `animate-fade-up`: opacity 0 → 1, translateY 12px → 0, 450ms |
| Button hover     | translateY −1px, background shift (fast), primary glow (base) |
| Button press     | scale .98 (fast) |
| Arrow nudge      | translateX 3px (base) |
| Card hover       | translateY −4px + `shadow-md` (base) |
| Thumbnail hover  | scale 1.05 (slow) |
| Skill tile hover | translateY −2px + `shadow-sm` |
| Carousel slide   | translateX (slow); autoplay every 6000ms, paused on hover and focus |
| Mobile menu open | `animate-fade-up` |
| Stagger, modal, toast, skeleton | **TBD** |

All animation and transitions turn off under `prefers-reduced-motion`, and carousel autoplay stops.

### Breakpoints

The system is fluid: `clamp()` type and auto-fit grids instead of fixed breakpoints.

| Name                      | Value   | Status |
| ------------------------- | ------- | ------ |
| `nav`                     | 801px   | Defined: SiteNav links show at `nav:flex` (collapsed at 800px and below) |
| Mobile / tablet / desktop |         | **TBD** (Tailwind's defaults stay available) |

### Dark mode

**TBD.** The design defines no dark theme. The scaffold's `.dark` variant stays unused until it does.

### Tailwind v4 theme

The design ships a `tailwind.config.js`. This project uses Tailwind v4, where the theme lives in CSS (`client/src/index.css`), so the config translates to the block below. shadcn's variables (`--background`, `--primary` and so on, set in `:root`) are mapped to design tokens in the next section.

```css
@import 'tailwindcss';
@import 'tw-animate-css';
@import 'shadcn/tailwind.css';
@import '@fontsource-variable/plus-jakarta-sans';
@import '@fontsource-variable/geist-mono';

@theme {
  /* Scales */
  --color-primary-50: #eef1fa;
  --color-primary-100: #e1e7f7;
  --color-primary-200: #c7d2f1;
  --color-primary-400: #3e5ba9;
  --color-primary-500: #334c93;
  --color-primary-700: #2c4280;

  --color-lavender: #dbd1ed;
  --color-lavender-50: #f8f6fc;
  --color-lavender-100: #f0ecf8;
  --color-lavender-200: #e6dff3;
  --color-lavender-300: #dbd1ed;

  --color-accent-50: #f4f6fa;
  --color-accent-100: #e8edf7;
  --color-accent-200: #d7e0f6;
  --color-accent-300: #c2d0f2;
  --color-accent-400: #abbeed;
  --color-accent-600: #526a91;
  --color-accent-800: #34476a;
  --color-accent-900: #1c2233;

  --color-ink-50: #f7f8fc;
  --color-ink-100: #eceef4;
  --color-ink-200: #dfe2eb;
  --color-ink-300: #b7bbcb;
  --color-ink-400: #8a90a5;
  --color-ink-500: #626982;
  --color-ink-700: #3d4560;
  --color-ink-800: #2a3145;
  --color-ink-900: #1c2233;

  --color-cream: #ede8d0;
  --color-cream-50: #f7f5ea;
  --color-cream-100: #f2eedc;

  /* Named colours */
  --color-periwinkle: #abbeed;
  --color-slate-blue: #526a91;
  --color-navy: #1c2233;
  --color-cloud: #f7f8fc;

  /* Status */
  --color-success: #2f7d5b;
  --color-warning: #a97a1f;
  --color-error: #c2465c;

  /* Semantic surfaces, borders, actions */
  --color-page: #f7f8fc;
  --color-wash: #f7f5ea;
  --color-tint: #f8f6fc;
  --color-inverse: #1c2233;
  --color-subtle: #eceef4;
  --color-default: #dfe2eb;
  --color-action: #3e5ba9;
  --color-action-hover: #334c93;
  --color-on-action: #ffffff;
  --color-focus: #abbeed;
  --color-scrim: rgb(28 34 51 / 0.5);

  /* Fonts */
  --font-sans: 'Plus Jakarta Sans Variable', system-ui, sans-serif;
  --font-display: 'Plus Jakarta Sans Variable', system-ui, sans-serif;
  --font-heading: var(--font-display);
  --font-mono: 'Geist Mono Variable', ui-monospace, monospace;
  --font-script: 'Mynerve', 'Segoe Print', cursive; /* handwritten owner name on the Home hero only */

  /* Type scale */
  --text-hero: clamp(64px, 11vw, 136px);
  --text-display: clamp(40px, 5.5vw, 56px);
  --text-h1: clamp(32px, 4vw, 40px);
  --text-h2: 32px;
  --text-h3: 24px;
  --text-h4: 20px;
  --text-body-lg: 18px;
  --text-body-lg--line-height: 1.6;
  --text-body: 16px;
  --text-body--line-height: 1.5;
  --text-sm: 14px;
  --text-xs: 12px;

  --leading-tight: 1.05;
  --leading-snug: 1.2;
  --leading-normal: 1.5;
  --leading-relaxed: 1.7;

  --tracking-tight: -0.03em;
  --tracking-snug: -0.015em;
  --tracking-normal: 0;
  --tracking-wide: 0.06em;

  /* Layout */
  --container-container: 1200px; /* max-w-container */
  --spacing-section: clamp(64px, 8vw, 112px); /* py-section */
  --breakpoint-nav: 801px;

  /* Radius: fixed px values, replacing shadcn's calc(var(--radius) * n) */
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 24px;
  --radius-2xl: 32px;

  /* Shadows and blur */
  --shadow-xs: 0 1px 2px rgba(28, 34, 51, 0.05);
  --shadow-sm: 0 1px 2px rgba(28, 34, 51, 0.04), 0 4px 12px rgba(28, 34, 51, 0.05);
  --shadow-md: 0 12px 32px -12px rgba(52, 71, 106, 0.22), 0 2px 6px rgba(28, 34, 51, 0.04);
  --shadow-lg: 0 24px 56px -20px rgba(52, 71, 106, 0.28), 0 4px 12px rgba(28, 34, 51, 0.05);
  --shadow-primary: 0 8px 20px -8px rgba(62, 91, 169, 0.55);
  --shadow-focus: 0 0 0 4px rgba(171, 190, 237, 0.55);
  --blur-glass: 16px;

  /* Motion */
  --ease-out-soft: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --animate-fade-up: fade-up 450ms cubic-bezier(0.22, 1, 0.36, 1) both;

  @keyframes fade-up {
    from { opacity: 0; transform: translateY(12px); }
    to { opacity: 1; transform: none; }
  }
}

/* v4 has no theme namespace for background images or named durations */
@utility bg-hero { background-image: linear-gradient(160deg, #ede8d0 0%, #f7f8fc 48%, #dbd1ed 100%); }
@utility bg-dark { background-image: linear-gradient(160deg, #34476a 0%, #1c2233 65%); }
@utility duration-fast { transition-duration: 150ms; }
@utility duration-base { transition-duration: 240ms; }
@utility duration-slow { transition-duration: 450ms; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
```

Notes:

- `rounded-full` is Tailwind's default (calc(infinity * 1px)), which looks the same as the design's 999px, so it isn't overridden.
- `--color-primary` itself (the DEFAULT, `bg-primary`) is shadcn's, mapped to primary-400 below. Same for `--color-card`, `--color-border` and so on.
- Check the exact Fontsource family names when installing; the names above are Fontsource's usual pattern.

### Mapping to shadcn

The shadcn variables in `:root` take design values, so shadcn primitives match the design without per-component overrides. shadcn uses `accent` as a hover surface (ghost buttons, menu highlights), not a text colour, so it gets the design's ghost hover colour; the accent **scale** (`accent-600` and so on) is separate.

| shadcn variable          | Design token | Matches design |
| ------------------------ | ------------ | -------------- |
| `background`             | ink-50 `#F7F8FC` | page background |
| `foreground`             | ink-900      | strong text |
| `card` / `popover`       | white        | cards |
| `card-foreground` / `popover-foreground` | ink-900 | |
| `primary`                | primary-400  | Button primary |
| `primary-foreground`     | white        | |
| `secondary`              | lavender-100 | Button soft |
| `secondary-foreground`   | accent-800   | |
| `accent`                 | lavender-50  | Button ghost hover |
| `accent-foreground`      | ink-900      | |
| `muted`                  | ink-100      | |
| `muted-foreground`       | ink-500      | muted text |
| `destructive`            | error        | |
| `border` / `input`       | ink-200      | `border-default` |
| `ring`                   | primary-400  | focus outline |

## Accessibility

### Contrast

Ratios (WCAG 2.x) for the pairs the components use:

| Pair | Ratio | Verdict |
| ---- | ----- | ------- |
| white on primary-400 (primary button) | 6.41 | AA |
| white on primary-500 (primary hover) | 8.09 | AAA |
| ink-900 on primary-400 | 2.47 | **Fails**: never dark text on primary |
| white on accent-800 (dark button) / accent-900 | 9.31 / 15.84 | AAA |
| accent-800 on lavender-100 (soft button, sky badge, eyebrow) | 8.01 | AAA |
| accent-800 on lavender-200 (soft hover) | 7.19 | AAA |
| primary-700 on primary-100 (blue badge) | 7.72 | AAA |
| accent-800 on accent-100 (steel badge) | 7.93 | AAA |
| white on accent-600 (active pill, subscribed) | 5.48 | AA |
| accent-600 on white (accent text, location) | 5.48 | AA |
| accent-600 on the lavender-200 band (accent phrase) | 4.23 | AA for large text only: fine for headings, never body text |
| lavender-300 on accent-900 / accent-800 (inverse accent) | 10.83 / 6.36 | AA+ |
| ink-900 on cloud | 14.92 | AAA |
| ink-700 on white / cloud (body) | 9.47 / 8.92 | AAA |
| ink-500 on white / cloud (muted) | 5.44 / 5.12 | AA |
| ink-500 on lavender-100 / cream-100 | 4.68 / 4.67 | AA, barely: go no lighter |
| primary-700 on white (links, "Read story") | 9.55 | AAA |
| white/70–82 on the dark gradient (accent-800 end) | 5.54–6.89 | AA |
| ink-400 on white | 3.18 | **Fails** for text: decorative icons only |
| amber-600 (warning) on white | 3.82 | Large text and icons only |
| periwinkle focus halo on white | 1.86 | **Below 3:1** on its own |

### Focus

**Deviation.** The design removes outlines and relies on the `shadow-focus` halo alone. On light surfaces that halo is 1.86:1, below the 3:1 minimum for non-text contrast, so every focusable element gets a 2px `primary-400` outline with a 2px offset (6.41:1) **plus** the halo:

```
focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400 focus-visible:shadow-focus
```

On dark surfaces the outline is `lavender-300`.

### Rules by area

| Area            | Rule |
| --------------- | ---- |
| Text contrast   | AA on every surface (table above). Muted text is ink-500 at the lightest; ink-400 is never text, including placeholders and read times. |
| Primary actions | White text on primary. |
| Reduced motion  | `prefers-reduced-motion` turns off all animation and transitions and stops carousel autoplay. |
| Icon buttons    | `aria-label` + `title` from the required `label` prop. |
| Icons           | `aria-hidden="true"`. |
| Filter pills    | `aria-pressed`, and the group is wrapped in `role="group"` with an `aria-label`. |
| Inputs          | Wrapped in `<label>`. Hint and error text are linked with `aria-describedby`; errors set `aria-invalid`. |
| Newsletter      | `type="email"`. A visible label, or `aria-label` when the label is hidden. Success is announced with `aria-live="polite"`. |
| Clickable cards | The title is a real `<a href>` stretched over the card, so cards work by keyboard and screen reader; focus shows the hover lift. |
| Carousel        | `aria-roledescription="carousel"`, dots with `aria-label="Slide n"` and `aria-current` on the active one, arrow-key navigation, autoplay paused on hover and focus. A visible pause control is **TBD**. |
| Nav             | `<nav>` landmark, real `href`s, `aria-current="page"` on the active link, `aria-expanded` / `aria-controls` on the menu button, Esc closes the menu. |
| Images          | Alt text from `Media.altText`. Card images that repeat the title use `alt=""`. |
| Status          | Never by colour alone: badges carry a label (Draft / Published). |
| Touch targets   | Controls are 40–56px. Raising sm buttons and filter pills to 44px on touch screens is **TBD**. |
| Headings        | One `h1` per page. Section titles default to `h2`, cards use `h3`. |
| Skip link       | "Skip to content" is the first focusable element on every public page: `sr-only` until focused, then fixed at the top left; it targets `#content` (the page area, `tabIndex={-1}`), past the nav. |
