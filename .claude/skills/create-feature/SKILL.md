---
name: create-feature
description: Build a feature from its approved plan. Use when the user starts building or implementing a feature that has been planned and approved ("build it", "implement the plan", "go ahead", "start coding", "let's build this", or approving a plan and asking to proceed), or when a plan exists in ./plans/<current-branch>.md. Reads the plan and the relevant /docs, pulls live library docs through Context7, writes the code, then stops and reports. Does not write tests, run QA or commit. If no approved plan exists, use plan-feature first.
---

# Build a feature from its approved plan

Write the code for an approved feature plan, following the conventions in `/docs`. Then stop and hand back.

## Scope

- **Does:** write and change the code the plan calls for: database schema and migrations, shared schemas and types, server and client code.
- **Does not:** write tests, run QA, commit, push or open a pull request. The user triggers `write-tests` and `run-qa-suite` themselves when ready.

## Steps

### 1. Find the approved plan

1. Run `git branch --show-current` and read `./plans/<branch>.md`. A branch with slashes maps to nested folders (`feature/blog-search` → `plans/feature/blog-search.md`).
2. If the plan was approved earlier in this conversation and differs from the file, use the approved version and say so.
3. If there is no approved plan, stop. Tell the user and suggest running `plan-feature` first. Don't build from an unapproved idea.

### 2. Read the docs

Read every doc listed under "Docs referenced" in the plan. Always also read:

- `docs/architecture.md`
- `docs/coding-standards.md`

Use the Project Docs list in `CLAUDE.md` for any other area the work touches (for example `docs/errors-and-validation.md` for routes that take input, `docs/security.md` for env variables or rendering stored content).

If the plan touches client React code (`client/src`), invoke the `vercel-react-best-practices` skill and read its "This project" section before writing components, pages or hooks. Open the individual `rules/*.md` files for the rules the work touches (for example `bundle-dynamic-imports` for a lazy admin page, `async-parallel` for a page that loads several resources).

### 3. Pull live library docs

Before using a library API, fetch its current docs through Context7 (`resolve-library-id`, then `query-docs`), as described in the Context7 Use section of `CLAUDE.md`. Ask for the version in the relevant `package.json`. Look up each library the feature touches, for example Prisma 7, Express 5, Zod 4, React 19, Tailwind 4 or shadcn/ui.

If Context7's docs conflict with a decision in `/docs`, follow `/docs` and note the conflict in the report.

### 4. Build

Work through the plan in dependency order:

1. Database: schema changes, migrations, hand-written SQL constraints and indexes.
2. Shared: Zod schemas in `shared/src/validators` and shared types.
3. Server: services, controllers, middleware, routes.
4. Client: API calls, components, pages.

While building:

- Follow the plan. If something in it turns out to be wrong or impossible, stop and ask before changing the approach. Small fixes that don't change the design (a missed import, a helper file) are fine; mention them in the report.
- Follow the docs: folder layout, naming, response shape, error codes, validation at the route boundary, owner scoping on admin queries.
- Don't add features, refactors or files the plan doesn't call for.
- If a `/docs` file needs updating because of the feature (a new route, table or env variable), update it and its Project Docs entry in `CLAUDE.md`.

### 5. Check it compiles

Run the type check and linter, and fix what they report in the code you wrote:

- `npx tsc --noEmit -p <package>` for each package you changed (or the package's own typecheck script, if it has one)
- `npm run lint`

This only confirms the code compiles and follows the lint rules. It is not testing or QA: don't write tests, start the app or run test suites.

### 6. Stop and report

Report in 2 to 3 lines: what was built, anything that differs from the plan, and anything left open (failing type check or lint errors you couldn't fix, doc conflicts). Then hand back. Don't start tests, QA or a commit.
