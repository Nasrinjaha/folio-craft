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

## Shared types

Types used by both client and server are defined once in `/shared` and imported from `@my-portfolio/shared`. Never copy a type into `client` or `server`. Request types are inferred from the Zod schemas in `shared/src/validators` with `z.infer` (see [architecture.md](architecture.md#shared)).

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

Rules marked "not enforced yet" are followed by hand and checked in review.
