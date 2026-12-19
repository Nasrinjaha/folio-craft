# Coding standards

These rules apply to all TypeScript in `client`, `server` and `shared`. See [architecture.md](architecture.md) for where code goes and file naming, and [api.md](api.md) for the error shape the server returns.

## TypeScript

- **Strict mode is on everywhere.** `tsconfig.base.json` (used by `server` and `shared`) and `client/tsconfig.app.json` both set `"strict": true`.
- The base config also turns on `noUncheckedIndexedAccess`, so `array[i]` and `record[key]` are typed as possibly `undefined`. The client config does not set it yet.
- `verbatimModuleSyntax` is on: import types with `import type`. ESLint enforces this (`consistent-type-imports`).

### No `any`

Don't use `any`. Use a real type, a generic, or `unknown` and narrow it.

```ts
// ✗
function parse(input: any) { ... }

// ✓
function parse(input: unknown): Post {
  return postSchema.parse(input);
}
```

### No unexplained `@ts-ignore`

Don't use `@ts-ignore` without a comment explaining why. Prefer `@ts-expect-error`, which fails once the error it hides is gone.

```ts
// @ts-expect-error: library types miss the `signal` option, fixed in v3 (see issue #123)
client.fetch(url, { signal });
```

## Formatting and linting

- **Prettier** formats all code: single quotes, semicolons, trailing commas, 2-space indent, 100-character lines, LF line endings. `prettier-plugin-tailwindcss` sorts Tailwind classes.
- **ESLint** lints all `.ts` and `.tsx` files (`eslint.config.js`): the recommended JS and `typescript-eslint` rules, React Hooks and React Refresh rules on the client, and `eslint-config-prettier` last so the two never disagree.
- Unused variables are errors. Prefix a deliberately unused one with `_`.
- Don't format by hand or argue style in review; run the scripts.

| Script                 | Does                       |
| ---------------------- | -------------------------- |
| `npm run format`       | Format everything.         |
| `npm run format:check` | Check formatting (CI).     |
| `npm run lint`         | Lint everything.           |
| `npm run lint:fix`     | Lint and auto-fix.         |

## Imports

Three groups, in this order, separated by a blank line:

1. External packages
2. Internal aliases (`@/…` in the client, `@my-portfolio/shared`)
3. Relative imports

```ts
import { useState } from 'react';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import type { Post } from '@my-portfolio/shared';

import { formatDate } from './format-date';
```

## Functions

Use function declarations with typed parameters and an explicit return type.

```ts
// ✗
const getSlug = (title) => title.toLowerCase();

// ✓
function getSlug(title: string): string {
  return title.toLowerCase();
}
```

Inline callbacks (`array.map((post) => post.id)`) can stay arrow functions; their types are inferred from the call.

## Async code

Use `async` / `await`, never `.then()` chains.

```ts
// ✗
function loadPost(slug: string): Promise<Post> {
  return fetch(`/api/v1/posts/${slug}`).then((res) => res.json());
}

// ✓
async function loadPost(slug: string): Promise<Post> {
  const res = await fetch(`/api/v1/posts/${slug}`);
  return parsePost(await res.json());
}
```

Every promise is awaited or returned, so its errors aren't lost.

## Errors

Throw real `Error` objects, never strings. On the server, throw `AppError(status, code, message)` for expected failures; the central error handler turns it into the error response (see [api.md](api.md#structure)).

```ts
// ✗
throw 'Post not found';

// ✓
throw new AppError(404, 'POST_NOT_FOUND', 'Post not found');
```

In a `catch`, the error is `unknown`; narrow it (`error instanceof Error`) before using it.

## Admin forms

Admin forms use **react-hook-form** (`useForm<z.input<S>, unknown, z.output<S>>` with `zodResolver(S)` from `@hookform/resolvers/zod`) and the shared schema `S` from `shared/src/validators`, the same one the route validates with. Map server `details` onto fields with `applyServerErrors` (`client/src/admin/hooks/use-admin-posts.ts`). Reorderable lists use `@dnd-kit/core` + `@dnd-kit/sortable` + `@dnd-kit/utilities` (legacy v6 / v10 API, not `@dnd-kit/react`), always with a keyboard sensor and a button alternative. Paragraph rich text uses **Tiptap v3** with individual extensions (`@tiptap/react`, `@tiptap/pm`, `@tiptap/core`, `@tiptap/extension-{document,paragraph,text,bold,italic,code,link}`, `@tiptap/extensions` for Placeholder and UndoRedo), never StarterKit, so no node or mark outside the stored format can be created. The editor is `React.lazy`-loaded inside the block editor. These libraries are imported only under `client/src/admin`.

## Data fetching (client)

The client fetches with **TanStack Query** (`@tanstack/react-query`).

- **Requests** go through `apiGet<T>(path, { signal })` in `client/src/lib/api.ts`. It returns `data` from `{ success, data }`, and otherwise throws an `ApiError` with `status`, `code`, `message` and `details` (a network failure is `status 0`, code `NETWORK_ERROR`).
- **Hooks** live in `client/src/hooks/queries.ts`, one per resource, with stable keys: `['profile']`, `['posts', params]`. Pages call the hooks; components get data as props.
- **Normalising:** hooks pass responses through `client/src/lib/normalize.ts`, so empty or partial data can't crash the UI: missing lists become `[]`, broken items are dropped, and an unusable profile becomes `PROFILE_NOT_FOUND`.
- **Defaults** (`lib/query-client.ts`): data is fresh for 5 minutes; network and 5xx errors are retried once; 4xx errors are never retried.
- **Parallel:** a page calls all its hooks at the top, so the requests start together (`async-parallel`). Each section renders its own pending, error or empty state.
- **Errors in the UI:** branch on `error.code` for specific messages (`PROFILE_NOT_FOUND`), and show the provisional ErrorState with `refetch` as the retry (see [ui.md](ui.md#shared-state-rules)).

## Shared types

Types used by both client and server are defined once in `/shared` and imported from `@my-portfolio/shared`. Never copy a type into `client` or `server`. Request types are inferred from the Zod schemas in `shared/src/validators` with `z.infer` (see [architecture.md](architecture.md#shared)).

## React performance

Client React code follows the **`vercel-react-best-practices`** skill (`.claude/skills/vercel-react-best-practices/`): 70 rules from Vercel Engineering in 8 categories, ranked by impact. Each rule file in its `rules/` folder has a wrong and a right example. The skill's "This project" section says which rules apply here; the short version:

- **Applies:** waterfalls (`async-`), bundle size (`bundle-`), client fetching (`client-`), re-renders (`rerender-`), rendering (`rendering-`), JavaScript (`js-`) and advanced patterns (`advanced-`).
- **Doesn't apply:** Next.js-only rules: React Server Components, server actions, `React.cache`, `after()`, hydration. Code examples that import from `next/*` are translated to plain React + Vite (for example `next/dynamic` → `React.lazy` + `<Suspense>`).
- **No new libraries from a rule.** SWR, `better-all` and `lru-cache` are not dependencies. Adding one is a planning decision, not a side effect of following a rule.
- **Effort.** CRITICAL and HIGH rules apply to all new code. Lower-impact rules apply to new code and to code you're already changing; don't refactor working code for them unprompted.

The rules that matter most day to day:

| Rule | In this project |
| --- | --- |
| `async-parallel` | Independent requests or Prisma queries run together with `Promise.all`, never one `await` after another. |
| `bundle-dynamic-imports`, `bundle-conditional` | Heavy or rarely used UI (the admin area, the post editor, the media dropzone) is loaded with `React.lazy` + `<Suspense>`. Public pages never import admin code (see [admin.md](admin.md)). |
| `bundle-barrel-imports` | No `index.ts` files in `client/src` that re-export a folder. Import each component from its own file. `@my-portfolio/shared` keeps its one entry point. |
| `rerender-derived-state-no-effect` | Compute values from props and state during render; don't copy them into state with `useEffect`. |
| `rerender-move-effect-to-event` | Logic that responds to a user action goes in the event handler, not an effect. |
| `rerender-no-inline-components` | Never define a component inside another component. |
| `rerender-functional-setstate` | Use `setX((prev) => …)` when the new value depends on the old one. |
| `rendering-conditional-render` | Use a ternary, not `&&`, when the left side can be `0` or `''`. |
| `server-no-shared-module-state` | On the Express server too: never keep request or user data in module-level variables. |

On a conflict between a rule and another doc, the other doc wins; say so in the plan or review.

## Testing

The server is tested with **Vitest** and **Supertest** against a **real Postgres test database**, so ordering, constraints and `select` allow-lists are checked for real, not mocked.

- **Where:** `server/test/**/*.test.ts`. Helpers in `server/test/helpers/`.
- **Run:** `npm run test -w server`.
- **Database:** `my_portfolio_test`, set in `server/.env.test` (template: `server/.env.test.example`). Setup steps are in [database-setup.md](database-setup.md). Before the run, `test/global-setup.ts` applies the migrations with `prisma migrate deploy`.
- **Safety:** the suite refuses to start unless the database name ends in `_test`, because it empties every table.
- **Isolation:** each test starts from an empty database (`resetDb()` truncates all app tables) and seeds only what it needs. Test files run one at a time (`fileParallelism: false`) because they share the database.
- **HTTP tests** call `createApp()` from `src/app.ts` with Supertest; they never start a server on a port.
- **What to cover for a route:** the success shape (exact keys), ordering, fields that must never appear (deep key scan), and each error status and `code`.
- **Seed data out of order** (shuffled `sortOrder`/`position`) so an ordering test fails if the code stops sorting.
- **Types:** the server's `tsconfig.json` only includes `src`, so `npm run typecheck` doesn't check test files and Vitest doesn't typecheck either. ESLint still lints them. A tests tsconfig is **TBD**.

The client's components are tested with **Vitest**, **Testing Library** and **jsdom**.

- **Where:** `client/test/**/*.test.tsx`, one file per component area (`core`, `content`, `blog`, `forms`). Setup in `client/test/setup.ts`, which loads the jest-dom matchers and cleans up after each test.
- **Run:** `npm run test -w client`. `vitest.config.ts` reuses the Vite config, so the `@` alias works in tests.
- **Types:** `client/tsconfig.test.json` is part of `tsc -b`, so `npm run typecheck` checks the tests too.
- **Query like a user:** by role and accessible name (`getByRole('button', { name: 'Next slide' })`), not by class or test id. Checking the name also tests the ARIA.
- **Interaction:** `@testing-library/user-event` for clicks and keys (Tab, Space, Enter, arrows). Use fake timers (`vi.useFakeTimers()`) for timed behaviour such as autoplay.
- **Pages:** `renderApp(path)` in `client/test/helpers/render.tsx` renders the real route table in a memory router with a fresh `QueryClient` (retries off). `stubApi()` in `client/test/helpers/api.ts` stubs `fetch` per API path with typed fixtures, a `'pending'` reply for loading states, or a function so a test can change the reply before a retry. Components that use `<Link>` render with `renderWithRouter()`.
- **What to cover for a component:** it renders its content, key variants set the right ARIA, and keyboard behaviour works. Visual checks belong on the `/dev/components` page (see [ui.md](ui.md#dev-component-gallery)).

## What the tooling enforces today

| Rule                                        | Enforced by                                        |
| ------------------------------------------- | -------------------------------------------------- |
| Strict mode                                 | `tsc`                                              |
| Formatting                                  | Prettier                                           |
| `import type` for types                     | ESLint (`consistent-type-imports`)                 |
| No `any`                                    | ESLint (`no-explicit-any`, from the recommended set) |
| No unused variables                         | ESLint                                             |
| `@ts-ignore` banned; `@ts-expect-error` needs a description | ESLint (`ban-ts-comment`, recommended defaults) |
| Import order                                | Not enforced yet                                   |
| Function declarations, explicit return types | Not enforced yet                                  |
| `async`/`await` over `.then`, no floating promises | Not enforced yet                            |
| No throwing strings                         | Not enforced yet                                   |
| React performance rules                     | Not enforced; checked in review with the `vercel-react-best-practices` skill. (React Hooks lint covers hook rules and effect dependencies.) |

Rules marked "not enforced yet" are followed by hand and checked in review.
