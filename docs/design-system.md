# Design System: Periwinkle

Foundations for the portfolio and blog site (React + Express + Tailwind). All values come from `tokens/*.css` in the design-system project. Anything the system does not define is marked **TBD**.

- Font: Plus Jakarta Sans (display + body), Geist Mono (dates, read times, code)
- Spacing: 8px grid
- Colour split: 60% cloud/white/cream surfaces · 30% lavender/periwinkle · 10% deep periwinkle actions

---

## 1. Colors

### Tailwind naming
The source tokens use legacy names (`blue-*`, `sky-*`, `steel-*`). In Tailwind they are renamed by role: `blue-*` → `primary-*`, `sky-*` → `lavender-*`, `steel-*` → `accent-*`. The class names below follow that mapping and use the `bg-` prefix. `text-`, `border-`, `ring-` etc. work the same way.

### Core palette
| Name | Hex | Tailwind class | Source token | Use |
|---|---|---|---|---|
| Deep periwinkle | `#3E5BA9` | `bg-primary` / `bg-primary-400` | `--periwinkle-600`, `--blue-400` | Primary buttons, active marks, logo square |
| Periwinkle | `#ABBEED` | `bg-periwinkle` / `bg-accent-400` | `--periwinkle-300`, `--steel-400` | Highlights, focus ring, art fills |
| Soft lavender | `#DBD1ED` | `bg-lavender` / `bg-lavender-300` | `--lavender-200`, `--sky-300` | Secondary surfaces, accent text on dark |
| Warm cream | `#EDE8D0` | `bg-cream` | `--cream-200` | Hero gradient start, washes |
| Slate blue | `#526A91` | `bg-slate-blue` / `bg-accent-600` | `--slate-600`, `--steel-600` | Accent text, active filter pill, carousel dot |
| Navy | `#1C2233` | `bg-navy` / `bg-ink-900` | `--navy-900`, `--steel-900`, `--ink-900` | Headings, dark sections |
| Cloud | `#F7F8FC` | `bg-cloud` / `bg-ink-50` | `--cloud-50`, `--ink-50` | Page background |
| White | `#FFFFFF` | `bg-white` | `--white` | Cards, inputs |
| Cream 50 | `#F7F5EA` | `bg-cream-50` | `--cream-50` | Section wash |
| Cream 100 | `#F2EEDC` | `bg-cream-100` | `--cream-100` | Cream surface |

### Primary ramp (deep periwinkle)
| Step | Hex | Tailwind class | Source token |
|---|---|---|---|
| 50 | `#EEF1FA` | `bg-primary-50` | `--blue-50` |
| 100 | `#E1E7F7` | `bg-primary-100` | `--blue-100` |
| 200 | `#C7D2F1` | `bg-primary-200` | `--blue-200` |
| 400 (base) | `#3E5BA9` | `bg-primary-400` | `--blue-400` |
| 500 (hover) | `#334C93` | `bg-primary-500` | `--blue-500` |
| 700 (links) | `#2C4280` | `bg-primary-700` | `--blue-700` |

### Lavender ramp
| Step | Hex | Tailwind class | Source token |
|---|---|---|---|
| 50 | `#F8F6FC` | `bg-lavender-50` | `--sky-50` |
| 100 | `#F0ECF8` | `bg-lavender-100` | `--sky-100` |
| 200 | `#E6DFF3` | `bg-lavender-200` | `--sky-200` |
| 300 | `#DBD1ED` | `bg-lavender-300` | `--sky-300` |

### Accent ramp (periwinkle → slate → navy)
| Step | Hex | Tailwind class | Source token |
|---|---|---|---|
| 50 | `#F4F6FA` | `bg-accent-50` | `--steel-50` |
| 100 | `#E8EDF7` | `bg-accent-100` | `--steel-100` |
| 200 | `#D7E0F6` | `bg-accent-200` | `--steel-200` |
| 300 | `#C2D0F2` | `bg-accent-300` | `--steel-300` |
| 400 | `#ABBEED` | `bg-accent-400` | `--steel-400` |
| 600 | `#526A91` | `bg-accent-600` | `--steel-600` |
| 800 | `#34476A` | `bg-accent-800` | `--steel-800` |
| 900 | `#1C2233` | `bg-accent-900` | `--steel-900` |

### Neutrals (ink)
| Step | Hex | Tailwind class | Use |
|---|---|---|---|
| 50 | `#F7F8FC` | `bg-ink-50` | Page bg, hover fill |
| 100 | `#ECEEF4` | `bg-ink-100` | Subtle borders, timeline line |
| 200 | `#DFE2EB` | `bg-ink-200` | Default borders, inactive dots |
| 300 | `#B7BBCB` | `bg-ink-300` | Hover borders |
| 400 | `#8A90A5` | `bg-ink-400` | Input icons, tertiary text |
| 500 | `#626982` | `bg-ink-500` | Muted text, meta |
| 700 | `#3D4560` | `bg-ink-700` | Body text |
| 800 | `#2A3145` | `bg-ink-800` | TBD (defined, unused) |
| 900 | `#1C2233` | `bg-ink-900` | Headings, strong text |

### Status
| Name | Hex | Tailwind class |
|---|---|---|
| Success | `#2F7D5B` | `bg-success` |
| Warning | `#A97A1F` | `bg-warning` |
| Error | `#C2465C` | `bg-error` |

Status tints (backgrounds for alerts/toasts) are **TBD**.

### Semantic aliases
| Role | Value | Tailwind class |
|---|---|---|
| Page background | ink-50 `#F7F8FC` | `bg-page` |
| Wash | cream-50 `#F7F5EA` | `bg-wash` |
| Tint | lavender-50 `#F8F6FC` | `bg-tint` |
| Card surface | white | `bg-card` |
| Inverse surface | navy `#1C2233` | `bg-inverse` |
| Text strong | ink-900 | `text-strong` |
| Text body | ink-700 | `text-body` |
| Text muted | ink-500 | `text-muted` |
| Text accent | slate `#526A91` | `text-accent` |
| Link | primary-700 `#2C4280` (hover ink-900 + underline) | `text-link` |
| Border subtle | ink-100 | `border-subtle` |
| Border default | ink-200 | `border-default` |
| Action primary / hover | primary-400 / primary-500 | `bg-action` / `hover:bg-action-hover` |
| On primary | white | `text-on-action` |
| Focus ring | periwinkle `#ABBEED` | `ring-focus` |
| Selection | lavender-200 bg, ink-900 text | `selection:bg-lavender-200` |

Dark mode: **TBD** (not defined).

---

## 2. Typography

Fonts load from Google Fonts:
```html
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">
```

| Token | Size | Tailwind class | Typical weight / leading / tracking |
|---|---|---|---|
| hero | `clamp(64px, 11vw, 136px)` | `text-hero` | 800, leading 1, tracking −0.03em* |
| display | `clamp(40px, 5.5vw, 56px)` | `text-display` | 700, leading 1.1, −0.03em |
| h1 | `clamp(32px, 4vw, 40px)` | `text-h1` | 700, leading 1.1, −0.03em |
| h2 | 32px | `text-h2` | 700, leading 1.2, −0.015em |
| h3 | 24px | `text-h3` | 700, leading 1.2, −0.015em |
| h4 | 20px | `text-h4` | 700, leading 1.2 |
| body-lg | 18px | `text-body-lg` | 400, leading 1.6 |
| body | 16px | `text-body` | 400, leading 1.5 |
| sm | 14px | `text-sm` | 400–600 |
| xs | 12px | `text-xs` | Mono meta (dates, counts) |

\*The readme says −0.05em for the hero, but the token is −0.03em. Confirm which one to use (TBD).

Component-specific sizes that sit off the scale (13, 15, 17, 18, 19, 22px) are listed per component in `ui.md`. Use arbitrary values (`text-[15px]`) or add them to the scale.

| Weights | Tailwind | | Line heights | Tailwind | | Tracking | Tailwind |
|---|---|---|---|---|---|---|---|
| 400 | `font-normal` | | 1.05 | `leading-tight` | | −0.03em | `tracking-tight` |
| 500 | `font-medium` | | 1.2 | `leading-snug` | | −0.015em | `tracking-snug` |
| 600 | `font-semibold` | | 1.5 | `leading-normal` | | 0 | `tracking-normal` |
| 700 | `font-bold` | | 1.7 | `leading-relaxed` | | 0.06em | `tracking-wide` |
| 800 | `font-extrabold` | | | | | | |

Base rules: headings use `text-wrap: balance`, paragraphs use `text-wrap: pretty`, and body text has `-webkit-font-smoothing: antialiased`.

---

## 3. Spacing (8px grid)

| Token | px | Tailwind (default scale) |
|---|---|---|
| space-half | 4 | `1` (hairline offsets only) |
| space-1 | 8 | `2` |
| space-2 | 16 | `4` |
| space-3 | 24 | `6` |
| space-4 | 32 | `8` |
| space-5 | 40 | `10` |
| space-6 | 48 | `12` |
| space-8 | 64 | `16` |
| space-10 | 80 | `20` |
| space-12 | 96 | `24` |

Tailwind's default scale already matches (1 unit = 4px), so use only the even steps above.

| Layout value | Value | Tailwind |
|---|---|---|
| Container max width | 1200px | `max-w-container` |
| Gutter | 24px | `px-6` |
| Card / bento gap | 24px | `gap-6` |
| Section spacing | `clamp(64px, …, 112px)` | `py-section` (exact middle value TBD) |

---

## 4. Radius

| Token | px | Tailwind class | Used for |
|---|---|---|---|
| sm | 8 | `rounded-sm` | TBD (defined, rarely used) |
| md | 12 | `rounded-md` | Buttons, inputs, icon buttons, nav links, skill tiles |
| lg | 16 | `rounded-lg` | Media/thumbnails, newsletter field |
| xl | 24 | `rounded-xl` | Cards, nav bar, carousel, mobile menu |
| 2xl | 32 | `rounded-2xl` | Hero / section containers |
| pill | 999 | `rounded-full` | Badges, filter pills, eyebrows, carousel dots |

One exception: the newsletter submit button uses 10px (`rounded-[10px]`).

Border width is 1px everywhere. The timeline node uses 2px.

---

## 5. Shadows & effects

| Token | Value | Tailwind class |
|---|---|---|
| xs | `0 1px 2px rgba(28,34,51,.05)` | `shadow-xs` |
| sm | `0 1px 2px rgba(28,34,51,.04), 0 4px 12px rgba(28,34,51,.05)` | `shadow-sm` |
| md | `0 12px 32px -12px rgba(52,71,106,.22), 0 2px 6px rgba(28,34,51,.04)` | `shadow-md` |
| lg | `0 24px 56px -20px rgba(52,71,106,.28), 0 4px 12px rgba(28,34,51,.05)` | `shadow-lg` |
| primary glow | `0 8px 20px -8px rgba(62,91,169,.55)` | `shadow-primary` |
| focus | `0 0 0 4px rgba(171,190,237,.55)` | `shadow-focus` |

| Effect | Value | Tailwind |
|---|---|---|
| Hero gradient | `linear-gradient(160deg, #EDE8D0 0%, #F7F8FC 48%, #DBD1ED 100%)` | `bg-hero` |
| Dark gradient | `linear-gradient(160deg, #34476A 0%, #1C2233 65%)` | `bg-dark` |
| Overlay scrim | `rgba(28,34,51,.5)` | `bg-scrim` |
| Glass blur | 16px | `backdrop-blur-glass` |

No other gradients are used. Z-index scale: **TBD** (only the mobile menu sets one, `z-20`).

---

## 6. Breakpoints

The system is fluid. It uses `clamp()` for type and `auto-fit` grids instead of fixed breakpoints.

| Name | Value | Status |
|---|---|---|
| Nav collapse | `max-width: 800px` | Defined (SiteNav `breakpoint` prop) |
| Mobile / tablet / desktop | | **TBD** |

Suggested Tailwind screen for the one defined breakpoint: `nav: '801px'`, so links show at `nav:flex`. Other screens: TBD.

---

## 7. Motion

| Token | Value | Tailwind |
|---|---|---|
| dur-fast | 150ms | `duration-fast` |
| dur-base | 240ms | `duration-base` |
| dur-slow | 450ms | `duration-slow` |
| ease-out | `cubic-bezier(.22,1,.36,1)` | `ease-out-soft` |
| ease-spring | `cubic-bezier(.34,1.56,.64,1)` | `ease-spring` (defined, unused; avoid bounce) |

| Interaction | Spec |
|---|---|
| Page enter | `fade-up`: opacity 0→1, translateY 12px→0, dur-slow |
| Button hover | translateY −1px, background shift (fast), primary glow (base) |
| Button press | scale .98 (fast) |
| Arrow nudge | translateX 3px (base) |
| Card hover | translateY −4px + shadow-md (base) |
| Thumbnail hover | scale 1.05 (slow) |
| Skill tile hover | translateY −2px + shadow-sm |
| Carousel slide | translateX, dur-slow. Autoplay every 6000ms, paused on hover |
| Mobile menu open | `fade-up`, dur-base |
| Stagger delays, modal, toast, skeleton | **TBD** |

```css
@keyframes fade-up { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: none } }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important } }
```

---

## 8. Tailwind config

```js
// tailwind.config.js
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#3E5BA9', 50: '#EEF1FA', 100: '#E1E7F7', 200: '#C7D2F1', 400: '#3E5BA9', 500: '#334C93', 700: '#2C4280' },
        lavender: { DEFAULT: '#DBD1ED', 50: '#F8F6FC', 100: '#F0ECF8', 200: '#E6DFF3', 300: '#DBD1ED' },
        accent: { 50: '#F4F6FA', 100: '#E8EDF7', 200: '#D7E0F6', 300: '#C2D0F2', 400: '#ABBEED', 600: '#526A91', 800: '#34476A', 900: '#1C2233' },
        ink: { 50: '#F7F8FC', 100: '#ECEEF4', 200: '#DFE2EB', 300: '#B7BBCB', 400: '#8A90A5', 500: '#626982', 700: '#3D4560', 800: '#2A3145', 900: '#1C2233' },
        cream: { DEFAULT: '#EDE8D0', 50: '#F7F5EA', 100: '#F2EEDC' },
        periwinkle: '#ABBEED',
        'slate-blue': '#526A91',
        navy: '#1C2233',
        cloud: '#F7F8FC',
        success: '#2F7D5B', warning: '#A97A1F', error: '#C2465C',
        page: '#F7F8FC', wash: '#F7F5EA', tint: '#F8F6FC', card: '#FFFFFF', inverse: '#1C2233',
        strong: '#1C2233', body: '#3D4560', muted: '#626982', link: '#2C4280',
        subtle: '#ECEEF4', default: '#DFE2EB',
        action: { DEFAULT: '#3E5BA9', hover: '#334C93' }, 'on-action': '#FFFFFF',
        focus: '#ABBEED',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        hero: 'clamp(64px,11vw,136px)', display: 'clamp(40px,5.5vw,56px)', h1: 'clamp(32px,4vw,40px)',
        h2: '32px', h3: '24px', h4: '20px', 'body-lg': '18px', body: '16px', sm: '14px', xs: '12px',
      },
      lineHeight: { tight: '1.05', snug: '1.2', normal: '1.5', relaxed: '1.7' },
      letterSpacing: { tight: '-0.03em', snug: '-0.015em', normal: '0', wide: '0.06em' },
      maxWidth: { container: '1200px' },
      borderRadius: { sm: '8px', md: '12px', lg: '16px', xl: '24px', '2xl': '32px', full: '999px' },
      boxShadow: {
        xs: '0 1px 2px rgba(28,34,51,.05)',
        sm: '0 1px 2px rgba(28,34,51,.04), 0 4px 12px rgba(28,34,51,.05)',
        md: '0 12px 32px -12px rgba(52,71,106,.22), 0 2px 6px rgba(28,34,51,.04)',
        lg: '0 24px 56px -20px rgba(52,71,106,.28), 0 4px 12px rgba(28,34,51,.05)',
        primary: '0 8px 20px -8px rgba(62,91,169,.55)',
        focus: '0 0 0 4px rgba(171,190,237,.55)',
      },
      backgroundImage: {
        hero: 'linear-gradient(160deg,#EDE8D0 0%,#F7F8FC 48%,#DBD1ED 100%)',
        dark: 'linear-gradient(160deg,#34476A 0%,#1C2233 65%)',
      },
      backdropBlur: { glass: '16px' },
      transitionDuration: { fast: '150ms', base: '240ms', slow: '450ms' },
      transitionTimingFunction: { 'out-soft': 'cubic-bezier(.22,1,.36,1)', spring: 'cubic-bezier(.34,1.56,.64,1)' },
      keyframes: { 'fade-up': { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'none' } } },
      animation: { 'fade-up': 'fade-up 450ms cubic-bezier(.22,1,.36,1) both' },
      screens: { nav: '801px' },
    },
  },
};
```

`border-default` / `border-subtle` come from the `default` / `subtle` colour keys.
