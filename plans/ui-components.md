# UI components (design system on shadcn)

## Goal
Build the portfolio's design-system components as typed React feature components on shadcn primitives, styled only with the Periwinkle tokens. A dev-only `/dev/components` page shows every component and variant for visual checks against the original design. The public pages are built from these later.

## Context
The client is still the Vite scaffold. `index.css` has shadcn's default neutral theme, not the design tokens. There's one shadcn primitive (`ui/button.tsx`, base-nova style on `@base-ui/react`), plus `cn`, `cva`, `lucide-react` and Geist (the design uses Plus Jakarta Sans and Geist Mono). There is no router and no client test setup. `docs/ui.md` already holds every component spec, the Tailwind v4 `@theme` block, the shadcn mapping and the accessibility rules, so this build turns that doc into code. `reference/Portfolio Site (standalone).html` is the original design, used for side-by-side visual checks.

Your decisions:
- **Theme:** Tailwind v4 `@theme` from ui.md, not the v3 `tailwind.config.js`.
- **Variants:** the full ui.md set.
- **Icon:** takes the Lucide component.
- **States:** minimal NewsletterForm loading and error states, built from tokens and recorded as provisional.

## Docs referenced
- docs/ui.md: layers (`ui/` primitives restyled only via tokens; feature components in `components/<area>`), naming (kebab-case files; a feature component imports the primitive of the same name under an alias), props (`variant` / `size` / `tone` unions defined once with `cva`; pages never pass colour or spacing classes), every component spec, shared states, the `@theme` block, the shadcn mapping, contrast and focus rules (2px `primary-400` outline + `shadow-focus`; `lavender-300` on dark), and reduced motion.
- docs/design-system.md: the raw values behind ui.md; §8 is not used as a file (your decision).
- docs/architecture.md: `client/src/components/<area>`, `components/ui`, `pages`.
- docs/coding-standards.md: strict TS, import order, the React performance rules (`bundle-dynamic-imports` / conditional loading for the dev page, `rerender-*` for the carousel timer).
- docs/api.md and docs/errors-and-validation.md: NewsletterForm's `source` and the email rule come from the shared `subscribeBodySchema`; the API wiring comes later.
- docs/database.md, docs/security.md: nothing applies (no data or rendering of stored HTML).

## Database
None.

## Shared
None. NewsletterForm reuses `subscribeBodySchema` and `SubscribeInput` from `@my-portfolio/shared`.

## Server
None.

## Client
**Setup**
| File | Create / Change | What |
| ---- | --------------- | ---- |
| client/package.json | Change | Add `@fontsource-variable/plus-jakarta-sans` and `@fontsource-variable/geist-mono`; remove `@fontsource-variable/geist`. Dev: `vitest` (^5.1.2, same as the server), `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`. Script `"test": "vitest run"`. |
| client/src/index.css | Change | Replace the scaffold theme with ui.md's Tailwind v4 block exactly: imports, `@theme` scales/type/radius/shadow/ease, the `@utility` gradients and durations, `:root` shadcn variables per "Mapping to shadcn", the base layer (page `ink-50`, `ink-900` text, Plus Jakarta Sans), and a global `prefers-reduced-motion` rule that turns off animations and transitions. |
| client/src/components/ui/badge.tsx, input.tsx, textarea.tsx | Create | Added with the shadcn CLI (`npx shadcn add badge input textarea`), unedited. They pick up the design through the `:root` mapping. |
| client/vitest.config.ts, client/test/setup.ts | Create | jsdom environment, `@` alias from the Vite config, jest-dom matchers, cleanup after each test. |
| client/tsconfig.test.json, client/tsconfig.json | Create / Change | Tests in `client/test` are typechecked by `tsc -b` (the client avoids the server's "tests aren't typechecked" gap). |

**Feature components.** Each one is a file named after it (kebab-case), with exported `XProps`, `cva` variants mapping only to tokens, and the ui.md spec for sizes, states, focus and ARIA. Every focusable element gets the outline + `shadow-focus` focus classes.
| File | What |
| ---- | ---- |
| core/button.tsx | Over `ui/button` (aliased). `variant` primary \| dark \| soft \| secondary \| ghost; `size` sm \| md \| lg; `iconLeft`, `iconRight`, `arrow` (trailing arrow nudges 3px on hover), `fullWidth`, `disabled`, `type`. |
| core/icon-button.tsx | Over `ui/button`. Required `label` → `aria-label` + `title`; `variant` outline \| primary \| solid \| soft \| glass; `size` (px, default 40; icon 45%). |
| core/badge.tsx | Over `ui/badge`. `tone` sky \| blue \| steel \| ink \| glass \| outline; `size` sm \| md. |
| core/filter-pill.tsx | `<button aria-pressed>` with `active`, `count`, `onClick`; plus `FilterPillGroup` (`role="group"` + required `aria-label`), as ui.md requires. |
| core/icon.tsx | `icon: LucideIcon`, `size` 20, `strokeWidth` 1.75, always `aria-hidden`. |
| content/section-title.tsx | `eyebrow`, `before`, `accent`, `after`, `description`, `as` (default h2), `size` hero \| display \| h1 \| h2 \| h3, `inverse`, `align`. Accent highlighter band via a `@utility` in index.css (token colour, not a page class). |
| content/bento-card.tsx | `<section>` with `title` (h3), `tone` white \| sky \| blue \| steel \| wash \| ink, `icon` chip or `action`, `padding`, `interactive`. |
| content/skill-tile.tsx | `icon`, `label`, `tone` sky \| blue \| steel \| white. Display-only. |
| content/timeline-item.tsx | `role`, `org`, `dates`, `description`, `current`, `last`. |
| blog/blog-card.tsx | `<article>`; the title is a real `<a href>` stretched over the card (focus shows the hover lift); fallback thumbnail fill from `tone`; category Badge; meta in mono. |
| blog/story-card.tsx | Journal card: `kind` glass Badge, `map-pin` + `location`, "Read story →" footer, read time in `ink-500` (ui.md deviation). Same stretched-link pattern. |
| blog/featured-carousel.tsx | `posts`, `autoPlay` (default 6000, 0 off), `onOpen(slug)`. `aria-roledescription="carousel"`; dots with `aria-label="Slide n"` + `aria-current`; Previous/Next IconButtons; ArrowLeft/ArrowRight anywhere inside it, looping; hidden slides are `inert` so Tab never lands in them; autoplay pauses on hover and focus, is off under reduced motion and with 1 post; 0 posts renders nothing. |
| forms/input.tsx | Over `ui/input` / `ui/textarea` (aliased). A `<label>` wrapping label, field box (`icon`) and hint/error; `useId` links hint/error via `aria-describedby`; `error` sets `aria-invalid` and the error border. |
| forms/newsletter-form.tsx | `label`, `placeholder`, `buttonLabel`, `inverse`, `source`, `onSubmit(input: SubscribeInput) => Promise<void>`. States: idle, **loading** (submit disabled, "Subscribing…", `aria-busy`), **success** (`accent-600` button, "Subscribed" + check, announced via `aria-live="polite"`, resets on edit), **invalid** (shared email schema; message under the field), **error** (rejected `onSubmit`: the error's message, or a generic one, in one `text-error` 13px line, `role="alert"`). |

**Dev page**
| File | Create / Change | What |
| ---- | --------------- | ---- |
| client/src/pages/dev/components-page.tsx | Create | Every component and every variant, size, tone and state in labelled sections, on light and dark (`bg-dark`) surfaces where the component has an `inverse` look. NewsletterForm demos with an `onSubmit` that succeeds, fails, or waits 2s. Sample images: none (fallback fills), so no assets are added. |
| client/src/main.tsx | Change | `import.meta.env.DEV && location.pathname === '/dev/components'` renders the page via `React.lazy`; otherwise `App` as now. In a production build the branch is dead code, so the page isn't bundled. No router yet. |

**Tests** (`client/test/components/<area>.test.tsx`)
- Render tests: each of the 15 components renders its content with default props, and key variants set the expected ARIA (IconButton name, Badge text, Icon `aria-hidden`, Input `aria-describedby` / `aria-invalid`, BlogCard/StoryCard link `href`).
- FilterPill keyboard: Tab focuses it; Space and Enter call `onClick`; `aria-pressed` follows `active`; the group has its label.
- FeaturedCarousel keyboard and behaviour: ArrowRight/ArrowLeft move the current dot and loop; the Previous/Next buttons work; Tab skips hidden slides; autoplay advances with fake timers, pauses while focused, and doesn't start for 1 post; 0 posts renders nothing.
- NewsletterForm: invalid email shows the message and doesn't call `onSubmit`; loading disables submit; success announces "Subscribed" and resets on typing; a rejected `onSubmit` shows the alert.

## Open questions
1. **Uncommitted newsletter work:** it's on this branch, uncommitted, from `newsletter-api`. Commit it there first, or this branch's diff will include it.
2. **TBDs left untouched** (your rule):
   - Button loading.
   - Input disabled styling: the native `disabled` passes through unstyled.
   - Carousel: whether to hide controls for 1 post (they stay visible), swipe, and a pause button.
   - 44px touch targets.
   - Skeletons and empty states.
   - Dark mode.
3. **Recorded in ui.md:**
   - **Icon (deviation):** it takes a component, not a name.
   - **NewsletterForm (provisional):** the loading and error styles, until they're designed.
   - **FilterPillGroup:** added.
   - **Dev page:** described in ui.md.

   Also updated: coding-standards.md "Testing" (client: Vitest + Testing Library + jsdom, `npm run test -w client`) and architecture.md (`client/test`, `pages/dev`).
4. **New dependencies:** two font packages, plus five dev-only test packages (listed above). Geist is removed.
5. **Scaffold:** `App.tsx` and `App.css` (the Vite demo) stay until the real pages are built. Changing the `:root` variables restyles them slightly; nothing uses them.

## QA Scenarios
1. **Happy path:** `npm run dev -w client`, open `http://localhost:5173/dev/components` → every component and variant renders in the design's fonts, colours, radii and shadows, matching `reference/Portfolio Site (standalone).html` side by side.
2. **Keyboard:** Tab through the page → every control shows the 2px periwinkle outline plus halo (`lavender-300` on dark); Space toggles a FilterPill (`aria-pressed` flips); arrow keys move the carousel and Tab never reaches a hidden slide.
3. **Prod boundary:** `npm run build -w client`, then search `dist` for the dev page → it isn't there; `/dev/components` in `vite preview` shows the normal app.
4. **Validation:** NewsletterForm with `hello@` → the inline email message, and `onSubmit` isn't called; a valid email with the "fails" demo → a red one-line alert; with the "slow" demo → submit disabled, "Subscribing…", then "Subscribed" + check, which resets when you type.
5. **Edge cases:** the carousel with 0 posts renders nothing; with 1 post, no autoplay; with reduced motion on (OS setting), no transitions and no autoplay.
6. **Contrast:** spot-check with DevTools that body, muted and badge text pass AA, per ui.md's contrast table.

## Verification
- `npm run test -w client`, and `npm run test -w server` (unchanged, still green).
- `npm run typecheck`, `npm run lint`, `npm run build -w client` (and grep `dist` for the dev page).
- Manual visual pass on `/dev/components` (scenarios 1, 2, 4, 5).
