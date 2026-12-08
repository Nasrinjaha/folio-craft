# CLAUDE.md

## Doc Convention

Whenever a new file is created in `/docs`, add it to the **Project Docs** section below with one line covering what it is about and when to read it. Keep the list in sync: when a doc is renamed or deleted, update or remove its entry.

Entry format:

```
- [`docs/<file>.md`](docs/<file>.md): <what it covers>. Read when <situation>.
```

## Context7 Use

Use the Context7 MCP server (`resolve-library-id`, then `query-docs`) to fetch current documentation before writing or changing code that uses a library, framework, CLI or cloud service, even a familiar one. Don't rely on memory: several libraries here are on major versions with breaking changes.

- **When:** API syntax, configuration, setup, migrations between versions, and library-specific errors.
- **Not for:** this project's own conventions (read `/docs`), business logic, refactoring or general programming questions.
- **Match the installed version.** Check the version in the relevant `package.json` and ask Context7 for that version's docs. Key versions today:

| Library               | Version | Watch for                                                           |
| --------------------- | ------- | ------------------------------------------------------------------- |
| Prisma                | 7       | Driver adapters (`@prisma/adapter-pg`), URL in `prisma.config.ts`, `prisma-client` generator |
| Express               | 5       | Async errors reach the error handler; changed path syntax           |
| React                 | 19      |                                                                     |
| Vite                  | 8       |                                                                     |
| Tailwind CSS          | 4       | Config in CSS (`@theme`), no `tailwind.config.js`                   |
| Zod                   | 4       | Changed error API and string formats vs Zod 3                       |
| TypeScript            | 6       |                                                                     |
| ESLint                | 10      | Flat config only                                                    |
| helmet                | 8       |                                                                     |
| shadcn/ui             | latest  | Tailwind v4 setup                                                   |

If Context7's docs conflict with a decision in `/docs`, follow `/docs` and point out the conflict.

## Skills

Project skills live in `.claude/skills/`. Invoke the matching skill with the Skill tool before starting the task it covers.

| Skill | Use when |
| --- | --- |
| `plan-feature` | Starting, scoping or designing a new feature, page, endpoint or change, and no approved plan exists yet. |
| `create-feature` | Building a feature whose plan is approved (`./plans/<branch>.md`). |
| `vercel-react-best-practices` | Writing, reviewing or refactoring client React code (`client/src`: components, pages, hooks, data fetching, lazy loading, bundle size, re-renders), and when parallelising async work in Express services. Read its "This project" section first: it says which of the 70 Vercel rules apply to this Vite SPA (Next.js-only rules don't). Also load it when reviewing React changes. |

Skills and `/docs` together: `/docs` decides conventions; `vercel-react-best-practices` decides how to make React code fast within them. On a conflict, follow `/docs` and say so. The project-level React performance rules are summarised in [`docs/coding-standards.md`](docs/coding-standards.md#react-performance).

## Project Docs

- [`docs/architecture.md`](docs/architecture.md): How the client, server and shared packages fit together, the server folder layout (routes, middleware, controllers, services, config, lib, test) and entry points, the client layout (route table, pages, components, hooks, lib), and naming rules. Read before adding a file, a route or a feature, or when unsure where code belongs.
- [`docs/database.md`](docs/database.md): Postgres + Prisma 7 setup, the dev demo seed, data model, delete rules, hand-written constraints, indexes, what admin auth stores (details in auth.md), public access, Cloudinary uploads and transactions. Read before changing the schema or a migration, writing a query, or touching admin auth or image uploads.
- [`docs/database-setup.md`](docs/database-setup.md): Step-by-step local setup in Bangla: create the Postgres role and database in pgAdmin, configure `DATABASE_URL`, the full `schema.prisma`, the first Prisma migration with hand-written `citext`, CHECK constraints and partial index, verifying in pgAdmin, the separate `my_portfolio_test` database for tests, and troubleshooting. Read when setting up the database or test database on a new machine, or creating or running a migration.
- [`docs/ui.md`](docs/ui.md): UI conventions (React, shadcn/ui, Tailwind v4, "Cotton Candy" / Periwinkle design system): component layers and props pattern, per-component specs (sizes, variants, states), public and admin layouts, content rules, design tokens with the Tailwind v4 `@theme` block and shadcn mapping, accessibility rules, where the built components live, stored icon names, the provisional skeleton / error / empty states, the Home page composition and the dev-only `/dev/components` gallery. Read before building or restyling any component or page.
- [`docs/design-system.md`](docs/design-system.md): The original "Periwinkle" design-system foundations as delivered by the designer: palette and ramps with legacy token names, typography, spacing, radius, shadows, motion and a Tailwind v3 `tailwind.config.js`. Read when checking a raw design value; for implementation follow `docs/ui.md`, which translates these to Tailwind v4 `@theme` and records the deliberate deviations.
- [`docs/auth.md`](docs/auth.md): Owner-only admin auth: Argon2id passwords, JWT access + rotating refresh tokens in cookies, CSRF, `requireAdmin` middleware, error codes and the login → refresh → logout sequence. Read before touching login, sessions, cookies or any `/api/v1/admin` route.
- [`docs/api.md`](docs/api.md): REST API under `/api/v1`: conventions, response shape, status and error codes, server layering, and every public, auth and admin route with examples. Read before adding or changing a route, controller, service or validator, or calling the API from the client.
- [`docs/coding-standards.md`](docs/coding-standards.md): TypeScript rules (strict, no `any`, `@ts-expect-error` with a reason), Prettier and ESLint, import order, function and async style, errors and shared types, React performance rules (from the `vercel-react-best-practices` skill, scoped to this Vite SPA), client data fetching (TanStack Query, `apiGet`, `ApiError`), testing (server: Vitest + Supertest against a real `_test` database; client: Vitest + Testing Library + jsdom), plus which rules the tooling enforces. Read before writing or reviewing any code or tests.
- [`docs/errors-and-validation.md`](docs/errors-and-validation.md): Zod validation at the route boundary with shared schemas, the 400 error shape and inline field errors on the client, `AppError`, the central error handler, and what is logged vs sent. Read before adding a route that takes input, a form, or any error handling.
- [`docs/admin.md`](docs/admin.md): The owner's admin area: where it lives (secret path, separate bundle), access, what is never exposed, and each admin page with its route, API calls, empty and error states and TBDs. Read before building or changing an admin page.
- [`docs/security.md`](docs/security.md): Secrets and env variables, JWT secret rotation, CORS, helmet headers, rate limits, escaping stored content, and links to the security rules in other docs. Read before adding an env variable, a public route, or anything that renders stored content.
