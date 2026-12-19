# Architecture

My-Portfolio is a PERN (Postgres, Express, React, Node) app written in TypeScript. It lives in one repo with three parts: `client`, `server` and `shared`.

## Overview

```
┌──────────────────────┐   HTTP / JSON   ┌───────────────────────────┐   Prisma   ┌──────────┐
│ client               │ ──────────────▶ │ server                    │ ─────────▶ │ Postgres │
│ React + Vite SPA     │ ◀────────────── │ Express + Node, REST API  │ ◀───────── │          │
└──────────────────────┘                 └───────────────────────────┘            └──────────┘
           ▲                                          ▲
           └────── shared (types, Zod schemas) ───────┘
```

- **server** exposes a REST API and owns all business logic. It is the only part that talks to the database, using Prisma.
- **client** is a single-page app. It talks only to the API and never touches the database directly.
- **shared** holds the types and Zod schemas both sides use, so request and response shapes and their validation are defined once.

## Server

Express + Node + Postgres + Prisma.

| Folder                    | Responsibility                                                                          |
| ------------------------- | --------------------------------------------------------------------------------------- |
| `/server/src/routes`      | Map HTTP method and path to middleware and a controller. No logic.                      |
| `/server/src/middleware`  | Cross-cutting request handling: validation, `requireAdmin`, rate limiting, the central error handler. |
| `/server/src/controllers` | Thin: read the validated input, call one service function, send the response.           |
| `/server/src/services`    | All business logic: transactions, Cloudinary calls, slug checks, ownership filters. Queries Prisma. |
| `/server/src/config`      | Startup configuration. `env.ts` validates `process.env` with Zod once and exports the typed `env`; read env variables through it, never `process.env` directly. |
| `/server/src/lib`         | Shared building blocks with no request knowledge: the single `prisma` client (`prisma.ts`), `AppError` (`app-error.ts`) and `toCsv` (`csv.ts`, the escaped CSV used by the subscriber export). |
| `/server/src/generated`   | The generated Prisma client (gitignored, rebuilt by `npm run db:generate`). Import from `generated/prisma/client.js`. |
| `/server/test`            | Vitest + Supertest tests against a real test database, with `helpers/` for resetting and seeding it. See [coding-standards.md](coding-standards.md#testing). |

Entry points: `src/app.ts` builds the Express app (helmet, CORS, JSON parser, the `/api/v1` router from `routes/index.ts`, then the not-found and error handlers) without listening, so tests can import it. `src/index.ts` starts it on `env.PORT`.

The Prisma schema is `server/prisma/schema.prisma`.

A request flows one way: `route → middleware → controller → service → Prisma → Postgres`. Each layer calls only the one below it. See [api.md](api.md) for the routes and response shape.

## Client

React + Vite single-page app.

| Folder                              | Responsibility                                                         |
| ----------------------------------- | ---------------------------------------------------------------------- |
| `/client/src/routes.tsx`            | The route table (React Router v7, data mode). `main.tsx` passes it to `createBrowserRouter`; tests pass it to `createMemoryRouter`. The public pages are children of the pathless `SiteLayout` route (nav and footer); the dev gallery and the `*` catch-all (admin, Not found) are outside it. |
| `/client/src/pages`                 | One component per route. Arranges feature components and fetches data; no raw styling beyond layout. |
| `/client/src/components/<area>`     | Feature components for one area (`core`, `content`, `blog`, `forms`, `layout`, `home`), built from UI primitives. `home` holds the Home page sections; `layout` holds the public site's frame (`site-layout.tsx`, `site-nav.tsx`, `site-footer.tsx`, `site-brand.ts`). |
| `/client/src/admin`                 | The admin area: a separate lazy chunk (`admin-app.tsx` is its root, loaded by `pages/catch-all-page.tsx` at the secret path). Holds its own `components` (`confirm-dialog`, `media/` with the MediaPicker, `categories/`, `posts/` with the posts table, post fields, block editor and preview), `hooks` (including `use-unsaved-changes.ts`), `lib` (`admin-api.ts`, `cloudinary-upload.ts`, `post-form.ts`, `markdown-import.ts`) and `pages`. Admin-only libraries (react-hook-form, `@hookform/resolvers`, `@dnd-kit/*`, and the `.md` import parser `mdast-util-from-markdown` / `mdast-util-gfm` / `micromark-extension-gfm`) are imported only from here, so they stay in the admin chunk. Never imported by public code except that one lazy import. |
| `/client/src/components/ui`         | shadcn UI primitives with no feature or business knowledge. `dialog.tsx` is used only by admin code, so it stays out of the public bundle. |
| `/client/src/pages/dev`             | Dev-only pages, loaded only when `import.meta.env.DEV` (the `/dev/components` gallery). Never in production builds. |
| `/client/src/hooks`                 | Shared React hooks. `queries.ts` has the TanStack Query hooks (`useProfile`, `usePosts`). |
| `/client/src/lib`                   | Small helpers: `api.ts` (`apiGet`, `ApiError`), `query-client.ts`, `format.ts` (dates, read time, years), `links.ts` (safe hrefs), `admin-gate.ts` (recognises the admin path by its hash), `icon-registry.ts`, `cn` (configured for the theme), the focus-ring classes. |
| `/client/test`                      | Component tests (Vitest + Testing Library, jsdom).                     |

Dependencies point down: pages use feature components, feature components use UI primitives. UI primitives never import from feature components or pages. See [ui.md](ui.md) for the full component conventions.

## Shared

`/shared` contains the code used by both client and server:

| Folder                   | Contents                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------ |
| `/shared/src/validators` | Zod schemas for request bodies, params and queries. The server validates requests with them; the admin forms use them with react-hook-form. |
| `/shared/src`            | Types used by both sides, such as API response shapes. Request types are inferred from the schemas with `z.infer`, not written by hand. Also `icons.ts`: `ICON_NAMES`, the stored icon names the API accepts and the client maps to Lucide icons. |

Put a type or schema here when both sides need it; keep side-specific ones in their own package. `shared` must not depend on `client` or `server`, and must not import anything server-only (Prisma, Node APIs), because it is bundled into the client.

## Naming

- **Files:** kebab-case, e.g. `project-card.tsx`, `auth-middleware.ts`.
- **Components:** PascalCase, e.g. `ProjectCard`.
- **Types and interfaces:** PascalCase, e.g. `ProjectResponse`.

## Profile lists

The seven profile lists (social links, facts, story paragraphs, skills, projects, experiences, services) share one implementation instead of seven copies:

- **Server:** `server/src/services/profile-lists/config.ts` defines `ProfileListConfig` (URL name, Prisma model, order column or `null` for automatically sorted lists, select, row → item mapper, create / update schemas, and optional hooks: an image column to check, a unique column to report as `409` on its field, a rule run on the merged row of a `PATCH`). `lists.ts` holds the seven configs (`PROFILE_LISTS`). `service.ts` is the one owner-scoped service (list, create at the end, update, delete, reorder in one transaction), `controllers/admin-profile.ts` builds the handlers and `routes/admin/profile.ts` the router (`profileListRouter(config)`), mounted for each config in `routes/admin/index.ts`. A new list is a new config, not new routes.
- **Client:** `client/src/admin/lib/profile-lists.ts` (`PROFILE_LIST_UI`) says what differs per list (titles, fields component, default and edit values, row summary, sortable); `components/profile/list-section.tsx` and `item-dialog.tsx` are written once and read it.

