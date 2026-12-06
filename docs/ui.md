# UI

The UI is built with React, shadcn/ui and Tailwind CSS v4. It keeps the visual style of the existing "Cotton Candy" portfolio design: calm, soft blues on white, a bento-card grid, big confident headings and lots of whitespace. The content (writing, projects and photos) comes first, not the chrome.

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

### Colour scales

| Scale  | Values |
| ------ | ------ |
| sky    | 50 `#F3FAFF`, 100 `#E4F5FF`, 200 `#C6EAFF`, 300 `#90D5FF` |
| blue   | 50 `#EEF7FF`, 100 `#DAEEFF`, 200 `#B5DEFF`, 400 `#57B9FF`, 500 `#3AA9F7`, 700 `#0F6CB0` |
| steel  | 50 `#F2F7FA`, 100 `#E3EEF5`, 200 `#C9DDEA`, 300 `#A3C8DE`, 400 `#77B1D4`, 600 `#517891`, 800 `#2E4A5E`, 900 `#1B2E3C` |
| ink    | 50 `#F6F9FB`, 100 `#ECF1F5`, 200 `#DAE3EA`, 300 `#B2C0CB`, 400 `#8496A4`, 500 `#5E7282`, 700 `#34495A`, 800 `#1C2C39`, 900 `#0F1C27` |
| status | success `#2E8B63`, warning `#B7791F`, error `#D6455D` |

### Semantic mapping to shadcn

| shadcn variable       | Token                                      |
| --------------------- | ------------------------------------------ |
| `primary`             | blue-400 (hover blue-500)                  |
| `primary-foreground`  | ink-900                                    |
| `secondary`           | sky-300                                    |
| `accent`              | steel-600                                  |
| `background`          | white                                      |
| `foreground`          | ink-900                                    |
| `muted-foreground`    | ink-500                                    |
| `border`              | ink-200                                    |
| `ring`                | blue-400                                   |
| `card`                | white                                      |
| inverse surface       | steel-900                                  |

### Typography

- **Fonts:** Plus Jakarta Sans for display and body text; Geist Mono for code, dates and read times.

| Token   | Size                          |
| ------- | ----------------------------- |
| hero    | `clamp(64px, 11vw, 136px)`    |
| display | `clamp(40px, 5.5vw, 56px)`    |
| h1      | `clamp(32px, 4vw, 40px)`      |
| h2      | 32px                          |
| h3      | 24px                          |
| h4      | 20px                          |
| body-lg | 18px                          |
| body    | TBD (current pages use 15–17px) |
| sm      | 14px                          |
| xs      | 12px                          |

- **Weights:** 400, 500, 600, 700, 800.
- **Line heights:** 1.05, 1.2, 1.5, 1.7.
- **Letter spacing:** -0.03em, -0.015em, 0, 0.06em (eyebrows).

### Spacing and layout

- Spacing scale (8px base): 4, 8, 16, 24, 32, 40, 48, 64, 80, 96px.
- Container max 1200px; gutter and bento gap 24px.

### Radius

sm 8px, md 12px, lg 16px, xl 24px, 2xl 32px, pill 999px.

### Shadows

xs, sm, md, lg (values TBD), a blue glow for primary buttons, and a 4px focus ring of blue-400 at 28% opacity.

### Gradients

- **hero:** sky-100 → white → blue-100
- **dark:** steel-800 → steel-900

### Motion

- Easing: ease-out `cubic-bezier(.22,1,.36,1)`, spring `cubic-bezier(.34,1.56,.64,1)`.
- Durations: 150ms, 240ms, 450ms.
- All animations turn off under `prefers-reduced-motion`.

### Breakpoints

TBD. The current design has no fixed breakpoints; it uses fluid `clamp()` type and auto-fit grids. Decide whether to keep Tailwind's defaults (sm 640, md 768, lg 1024, xl 1280) or custom values.

### Dark mode

TBD.

## Accessibility

- Text passes WCAG AA contrast on every surface. Blue buttons use dark text (ink-900), not white.
- Every interactive element has a visible focus ring.
- Icon buttons have accessible labels.
- Images use the alt text stored in Media.
