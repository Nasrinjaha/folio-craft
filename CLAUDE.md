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

## Project Docs

- [`docs/architecture.md`](docs/architecture.md): How the client, server and shared packages fit together, the server and client folder layout, and naming rules. Read before adding a file, a route or a feature, or when unsure where code belongs.
- [`docs/database.md`](docs/database.md): Postgres + Prisma 7 setup, data model, delete rules, hand-written constraints, indexes, what admin auth stores (details in auth.md), public access, Cloudinary uploads and transactions. Read before changing the schema or a migration, writing a query, or touching admin auth or image uploads.
- [`docs/database-setup.md`](docs/database-setup.md): Step-by-step local setup in Bangla: create the Postgres role and database in pgAdmin, configure `DATABASE_URL`, the full `schema.prisma`, the first Prisma migration with hand-written `citext`, CHECK constraints and partial index, verifying in pgAdmin, and troubleshooting. Read when setting up the database on a new machine or creating or running a migration.
- [`docs/ui.md`](docs/ui.md): UI conventions (React, shadcn/ui, Tailwind v4, "Cotton Candy" style): component layers and props pattern, public and admin layouts, design tokens and accessibility rules. Read before building or restyling any component or page.
- [`docs/auth.md`](docs/auth.md): Owner-only admin auth: Argon2id passwords, JWT access + rotating refresh tokens in cookies, CSRF, `requireAdmin` middleware, error codes and the login → refresh → logout sequence. Read before touching login, sessions, cookies or any `/api/v1/admin` route.
- [`docs/api.md`](docs/api.md): REST API under `/api/v1`: conventions, response shape, status and error codes, server layering, and every public, auth and admin route with examples. Read before adding or changing a route, controller, service or validator, or calling the API from the client.
- [`docs/coding-standards.md`](docs/coding-standards.md): TypeScript rules (strict, no `any`, `@ts-expect-error` with a reason), Prettier and ESLint, import order, function and async style, errors and shared types, plus which rules the tooling enforces. Read before writing or reviewing any code.
- [`docs/errors-and-validation.md`](docs/errors-and-validation.md): Zod validation at the route boundary with shared schemas, the 400 error shape and inline field errors on the client, `AppError`, the central error handler, and what is logged vs sent. Read before adding a route that takes input, a form, or any error handling.
- [`docs/admin.md`](docs/admin.md): The owner's admin area: where it lives (secret path, separate bundle), access, what is never exposed, and each admin page with its route, API calls, empty and error states and TBDs. Read before building or changing an admin page.
- [`docs/security.md`](docs/security.md): Secrets and env variables, JWT secret rotation, CORS, helmet headers, rate limits, escaping stored content, and links to the security rules in other docs. Read before adding an env variable, a public route, or anything that renders stored content.
