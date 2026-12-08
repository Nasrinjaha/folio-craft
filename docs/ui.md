# UI

The UI is built with React, shadcn/ui and Tailwind CSS v4. It keeps the visual style of the existing "Cotton Candy" portfolio design: a bento-card grid, big confident headings and lots of whitespace, in a calm palette of deep periwinkle, soft lavender and warm cream on a cool off-white page, with navy for text and dark surfaces. The source of truth for the tokens is the design's UI kit ("Portfolio — UI kit"). The content (writing, projects and photos) comes first, not the chrome.

This doc records decisions already made in the current design. Anything not yet decided is marked **TBD**; don't invent values for it.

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

Each component in the current design maps to a feature component built on shadcn.

| Area         | Components                                                                                     |
| ------------ | ---------------------------------------------------------------------------------------------- |
| `core`       | Button, IconButton, Badge, FilterPill, Icon. Icons use `lucide-react`, which the design already uses by name. |
| `content`    | BentoCard, SectionTitle (eyebrow, plain text and accent-coloured words), SkillTile, TimelineItem |
| `blog`       | BlogCard, StoryCard (journal), FeaturedCarousel                                                |
| `forms`      | Input, NewsletterForm                                                                          |
| `navigation` | SiteNav (sticky, pill-shaped), SiteFooter                                                      |

### Naming

- Files are kebab-case: `bento-card.tsx`, `filter-pill.tsx`.
- Components and their prop types are PascalCase: `BentoCard`, `BentoCardProps`.
- A feature component wrapping a primitive of the same name (e.g. `core/Button` over `ui/button`) imports the primitive under an alias so the two never clash.

### Props pattern

Visual options go through three props, each a small string union:

- `variant`: the kind of thing, e.g. `primary | secondary | ghost`, `light | dark`.
- `size`: `sm | md | lg`.
- `tone`: the colour intent, e.g. `neutral | accent | success | warning | error`.

Variants are defined in one place per component (with `cva`, as shadcn does) and map only to tokens. Pages pass these props; they don't pass `className` to change colour, type or spacing.

### Variant or new component?

- **Add a variant** when the element has the same structure and behaviour and only its look changes (a dark BentoCard, a small Badge, an error-toned Input).
- **Add a component** when the structure, content or behaviour differs (StoryCard vs BlogCard), or when a variant would need props that only it uses.

## Public site layout patterns

### Page shell

A centred container (max 1200px) with fluid side padding, the sticky SiteNav at the top and a dark rounded SiteFooter at the bottom.

### Home

- A bento grid: auto-fit columns, minimum 440px, 24px gap.
- Full-width sections for the hero, featured posts and the journal.
- Cards: About, Skills, Projects, Experience, Services and a dark "Let's work together" card.

### Blog list

A dark gradient header, a newsletter row, a row of category filter pills and a card grid (auto-fill, minimum 300px).

### About

An intro with fact pills and a photo, the "My story" paragraphs with a quote figure, the journal with kind filter pills and counts, and a dark newsletter band.

### Post page

- A narrow reading column: header 720px, body 680px.
- A 21:9 cover image.
- The rendered post blocks: paragraph, heading, code, quote and image (`P`, `H2`, `PRE`, `QUOTE`, `IMAGE`).
- A subscribe band, then a "Keep reading" grid of 3.

### Images

Images come from Cloudinary.

| Use                   | Aspect ratio | Sizes |
| --------------------- | ------------ | ----- |
| Post cover            | 21:9         | TBD   |
| Blog / story card     | TBD          | TBD   |
| Project image         | TBD          | TBD   |
| Owner photo           | TBD          | TBD   |
| In-post image block   | TBD          | TBD   |

Lazy-loading rules: TBD. Alt text always comes from `Media.altText`.

## Admin area layout patterns

The admin area sits behind the secret route (see [database.md](database.md#admin-access)).

- **Password page:** a single centred card with one password field, an error state and a lockout message.
- **Admin shell:** a side navigation for Posts, Categories, Profile, Media and Subscribers, with a top bar for logout. Exact look TBD; it reuses the same tokens as the public site.
- **Data tables:** shadcn Table (TanStack Table TBD) for posts, subscribers and media, with search, filters, status badges (Draft / Published) and row actions.
- **Forms:** shadcn Form with react-hook-form and the same Zod schemas the API uses, imported from `shared/src/validators`. The post editor has a reorderable block list and an image picker that uploads to Cloudinary.
- **Stat cards:** published posts, drafts, journal entries and active subscribers, built on BentoCard.
- **Media library:** a grid with a signed-upload dropzone, upload progress and alt-text editing.
- **Feedback:** toasts for save, publish and delete, and a confirm dialog for every delete.

## Tokens

Tokens are defined in Tailwind's `@theme` and mapped to shadcn's CSS variables. Components use tokens only, never raw values.

### Palette at a glance

| Role       | Colour                         | Hex       | Used for                                                       |
| ---------- | ------------------------------ | --------- | -------------------------------------------------------------- |
| Primary    | Deep periwinkle                | `#3E5BA9` | Primary buttons, links on dark, active pills, brand marks      |
| Secondary  | Lavender                       | `#DBD1ED` | Soft chips, secondary buttons, the hero gradient's end         |
| Accent     | Slate                          | `#526A91` | Accent words in headings, eyebrows, secondary text             |
| Warm wash  | Cream                          | `#F2EEDC` | Warm section backgrounds, the hero gradient's start            |
| Page       | Cloud                          | `#F7F8FC` | The page background (not pure white)                           |
| Card       | White                          | `#FFFFFF` | Cards and popovers, sitting on the cloud page                  |
| Ink / dark | Navy                           | `#1C2233` | Headings, the footer and other dark surfaces                   |
| Focus      | Light periwinkle               | `#ABBEED` | Focus halo, light accents on dark surfaces                     |

The design pairs one cool family (periwinkle → slate → navy) with two soft tints (lavender and cream). Cream is the only warm colour; keep it for washes and backgrounds, not text or buttons.

### Colour scales

The ramps keep their legacy names (`blue`, `sky`, `steel`) so existing component code still reads naturally, but their colours changed: `blue` is now periwinkle and `sky` is now lavender.

| Scale                     | Values |
| ------------------------- | ------ |
| blue (periwinkle, primary) | 50 `#EEF1FA`, 100 `#E1E7F7`, 200 `#C7D2F1`, 400 `#3E5BA9`, 500 `#334C93` (hover), 700 `#2C4280` (links) |
| sky (lavender, secondary)  | 50 `#F8F6FC`, 100 `#F0ECF8`, 200 `#E6DFF3`, 300 `#DBD1ED` |
| steel (periwinkle → slate → navy, accent) | 50 `#F4F6FA`, 100 `#E8EDF7`, 200 `#D7E0F6`, 300 `#C2D0F2`, 400 `#ABBEED`, 600 `#526A91`, 800 `#34476A`, 900 `#1C2233` |
| cream (warm wash)          | 50 `#F7F5EA`, 100 `#F2EEDC`, 200 `#EDE8D0` |
| ink (cool navy neutrals)   | 50 `#F7F8FC`, 100 `#ECEEF4`, 200 `#DFE2EB`, 300 `#B7BBCB`, 400 `#8A90A5`, 500 `#626982`, 700 `#3D4560`, 800 `#2A3145`, 900 `#1C2233` |
| status                     | success `#2F7D5B` (green-600), warning `#A97A1F` (amber-600), error `#C2465C` (red-600) |

Named core colours are aliases of ramp steps, not extra colours:

| Alias            | Same as                 |
| ---------------- | ----------------------- |
| `periwinkle-600` | blue-400 `#3E5BA9`      |
| `periwinkle-300` | steel-400 `#ABBEED`     |
| `lavender-200`   | sky-300 `#DBD1ED`       |
| `slate-600`      | steel-600 `#526A91`     |
| `navy-900`       | steel-900 = ink-900 `#1C2233` |
| `cloud-50`       | ink-50 `#F7F8FC`        |

### Semantic tokens

Components use these role names rather than ramp steps wherever one fits.

| Group      | Token                  | Value                         |
| ---------- | ---------------------- | ----------------------------- |
| Background | `bg-page`              | cloud-50                      |
|            | `bg-wash`              | cream-50                      |
|            | `bg-tint`              | sky-50                        |
| Surface    | `surface-card`         | white                         |
|            | `surface-sky`          | sky-100                       |
|            | `surface-blue`         | blue-100                      |
|            | `surface-steel`        | steel-100                     |
|            | `surface-cream`        | cream-100                     |
|            | `surface-inverse`      | navy-900                      |
| Text       | strong                 | ink-900 (headings)            |
|            | body                   | ink-700                       |
|            | muted                  | ink-500                       |
|            | inverse                | white                         |
|            | accent                 | slate-600                     |
|            | link                   | blue-700                      |
| Border     | `border-subtle`        | ink-100                       |
|            | `border-default`       | ink-200                       |
|            | `border-strong`        | ink-900                       |
| Action     | `action-primary`       | periwinkle-600 (hover blue-500) |
|            | `action-on-primary`    | white                         |
|            | `action-dark`          | navy-900                      |
| Focus      | `focus-ring`           | periwinkle-300                |
| Status     | success, warning, error | green-600, amber-600, red-600 |

**Tones for chips and tiles.** The `tone` enum stored on Skill and Service (`BLUE`, `SKY`, `STEEL`; see [database.md](database.md#owner-and-profile)) maps to `surface-blue`, `surface-sky` and `surface-steel`, with ink-900 text on all three.

### Naming in Tailwind v4

The design's CSS names some colour roles `--text-*` (for example `--text-body: ink-700`) and also names font sizes `--text-*` (`--text-body: 16px`). Those collide: in the design file the size is declared later and wins, so `color: var(--text-body)` silently falls back. Tailwind v4 also reserves the `--text-*` namespace for font sizes. So in `@theme`:

- Font sizes stay `--text-*` (`--text-body: 16px` → `text-body`).
- Text colour roles become `--color-fg-*`: `--color-fg-strong`, `--color-fg-body`, `--color-fg-muted`, `--color-fg-inverse`, `--color-fg-accent`, `--color-fg-link` (utilities `text-fg-body` and so on).
- Ramps, aliases, surfaces, backgrounds and borders become `--color-*` (`--color-blue-400`, `--color-surface-cream`, `--color-bg-page`, `--color-border-subtle`), giving `bg-surface-cream`, `border-border-subtle` and so on.

### Semantic mapping to shadcn

shadcn uses `accent` as a hover/highlight **surface** (menu items, ghost buttons), not as a text colour. The brand accent (slate) therefore lives in `fg-accent`, and shadcn's `accent` gets a pale surface.

| shadcn variable          | Token                                    |
| ------------------------ | ---------------------------------------- |
| `background`             | cloud-50 (`bg-page`)                     |
| `foreground`             | ink-900                                  |
| `card` / `popover`       | white                                    |
| `card-foreground` / `popover-foreground` | ink-900                  |
| `primary`                | periwinkle-600 = blue-400 (hover blue-500) |
| `primary-foreground`     | white                                    |
| `secondary`              | lavender-200 = sky-300                   |
| `secondary-foreground`   | ink-900                                  |
| `accent`                 | steel-100                                |
| `accent-foreground`      | ink-900                                  |
| `muted`                  | ink-100                                  |
| `muted-foreground`       | ink-500                                  |
| `destructive`            | red-600                                  |
| `border` / `input`       | ink-200                                  |
| `ring`                   | periwinkle-600 for the outline; periwinkle-300 for the soft halo (see [Accessibility](#accessibility)) |
| inverse surface          | navy-900                                 |

### Typography

- **Fonts:** Plus Jakarta Sans for display and body text; Geist Mono for code, dates and read times. Fallbacks: `system-ui, sans-serif` and `ui-monospace, monospace`.

| Token   | Size                          |
| ------- | ----------------------------- |
| hero    | `clamp(64px, 11vw, 136px)`    |
| display | `clamp(40px, 5.5vw, 56px)`    |
| h1      | `clamp(32px, 4vw, 40px)`      |
| h2      | 32px                          |
| h3      | 24px                          |
| h4      | 20px                          |
| body-lg | 18px                          |
| body    | 16px                          |
| sm      | 14px                          |
| xs      | 12px                          |

- **Weights:** regular 400, medium 500, semibold 600, bold 700, black 800.
- **Line heights:** tight 1.05, snug 1.2, normal 1.5 (body default), relaxed 1.7.
- **Letter spacing:** tight -0.03em, snug -0.015em, normal 0, wide 0.06em (eyebrows).
- **Body defaults:** `bg-page` background, body text colour (ink-700), 16px, line height 1.5, antialiased.

### Spacing and layout

- The design's spacing scale (8px base): 4 (hairline offsets only), 8, 16, 24, 32, 40, 48, 64, 80, 96px.
- Tailwind v4's spacing unit stays at its default 4px, so the design's steps map to `1` (4px), `2` (8px), `4` (16px), `6` (24px), `8` (32px), `10` (40px), `12` (48px), `16` (64px), `20` (80px), `24` (96px). Use only these steps.
- Container max 1200px; gutter and bento gap 24px. Borders are 1px.

### Radius

sm 8px, md 12px, lg 16px, xl 24px, 2xl 32px, pill 999px.

| Radius | Used for         |
| ------ | ---------------- |
| md     | Controls (inputs, buttons that aren't pills) |
| lg     | Media            |
| xl     | Cards            |
| 2xl    | Hero containers  |
| pill   | Chips, filter pills, the nav |

### Shadows

Shadows are tinted with navy and steel, never pure black.

| Token   | Value |
| ------- | ----- |
| xs      | `0 1px 2px rgba(28,34,51,.05)` |
| sm      | `0 1px 2px rgba(28,34,51,.04), 0 4px 12px rgba(28,34,51,.05)` |
| md      | `0 12px 32px -12px rgba(52,71,106,.22), 0 2px 6px rgba(28,34,51,.04)` |
| lg      | `0 24px 56px -20px rgba(52,71,106,.28), 0 4px 12px rgba(28,34,51,.05)` |
| blue    | `0 8px 20px -8px rgba(62,91,169,.55)`: glow under primary buttons |
| focus   | `0 0 0 4px rgba(171,190,237,.55)`: periwinkle-300 halo at 55% |

Overlay scrim (behind dialogs and sheets): `rgba(28,34,51,.5)`, navy at 50%.

### Gradients

- **hero:** `linear-gradient(160deg, cream-200 0%, cloud-50 48%, lavender-200 100%)`: warm cream through the cool page colour into lavender.
- **dark:** `linear-gradient(160deg, steel-800 0%, navy-900 65%)`: dark headers, the footer and dark bands.

### Motion

- Easing: ease-out `cubic-bezier(.22,1,.36,1)`, spring `cubic-bezier(.34,1.56,.64,1)`.
- Durations: fast 150ms, base 240ms, slow 450ms.
- All animations turn off under `prefers-reduced-motion`.

### Breakpoints

TBD. The current design has no fixed breakpoints; it uses fluid `clamp()` type and auto-fit grids. Decide whether to keep Tailwind's defaults (sm 640, md 768, lg 1024, xl 1280) or custom values.

### Dark mode

TBD. The palette has no dark-theme values yet.

## Accessibility

Contrast ratios (WCAG 2.x) of the palette's main pairs:

| Pair                                   | Ratio  | Verdict                                   |
| -------------------------------------- | ------ | ----------------------------------------- |
| white on periwinkle-600 (primary button) | 6.41 | AA                                        |
| white on blue-500 (primary hover)      | 8.09   | AAA                                       |
| ink-900 on periwinkle-600              | 2.47   | **Fails**: never use dark text on primary |
| ink-900 on cloud-50                    | 14.92  | AAA                                       |
| ink-700 (body) on cloud-50             | 8.92   | AAA                                       |
| ink-500 (muted) on white / cloud-50    | 5.44 / 5.12 | AA                                   |
| ink-500 on cream-100 / sky-100         | 4.67 / 4.68 | AA, barely: don't go lighter          |
| ink-400 on white                       | 3.18   | **Fails** for text: disabled and decorative only |
| slate-600 (accent) on white / cream-100 | 5.48 / 4.71 | AA                                   |
| blue-700 (link) on white               | 9.55   | AAA                                       |
| ink-900 on lavender-200 / periwinkle-300 | 10.83 / 8.54 | AAA                                 |
| white on navy-900 / steel-800          | 15.84 / 9.31 | AAA                                 |
| periwinkle-300 on navy-900             | 8.54   | AAA                                       |
| green-600 / red-600 on white           | 4.99 / 4.86 | AA                                   |
| amber-600 on white                     | 3.82   | Large text and icons only                 |
| periwinkle-300 on white (focus halo)   | 1.86   | **Below 3:1** on its own                  |

Rules that follow:

- Text passes WCAG AA contrast on every surface.
- **Primary buttons use white text** on periwinkle (`primary-foreground` = white). Dark text on primary fails.
- Muted text is ink-500 at the lightest. ink-400 and lighter are never used for readable text, including placeholders.
- Warning text uses amber-600 only at 18px+ or bold 14px+; otherwise pair the amber icon with ink-900 text.
- **Focus:** the design's 4px periwinkle-300 halo alone is too faint on light surfaces (1.86:1, below the 3:1 non-text minimum). Every focusable element shows a 2px periwinkle-600 outline (6.41:1) with the halo around it. On dark surfaces the halo alone is fine (8.54:1 on navy).
- Every interactive element has a visible focus ring.
- Icon buttons have accessible labels.
- Status is never shown by colour alone: badges carry a label (Draft / Published).
- Images use the alt text stored in Media.
