# Errors and validation

How request input is validated and how errors travel from the server to the client. See [api.md](api.md) for the response shape, status codes and error codes, and [coding-standards.md](coding-standards.md#errors) for how to throw errors in code.

## Rules

1. All request input is validated with Zod at the route boundary, before it reaches a controller.
2. Schemas live in `shared/src/validators`, so the client and server validate against the same rules.
3. Validation failures return `400` with a typed error the client can render inline next to each field.
4. Unexpected errors are caught by a single Express error-handling middleware. It logs full context on the server and returns a safe generic message.
5. Raw error messages and stack traces are never sent to the client.

## Validation

### At the route boundary

Every route that takes input runs the `validate` middleware (in `server/src/middleware`) with a schema for each part it reads: `body`, `params` and `query`.

```ts
router.patch(
  '/admin/posts/:id',
  requireAdmin,
  validate({ params: idParamSchema, body: updatePostSchema }),
  updatePost,
);
```

`validate` parses each part with `schema.safeParse`:

- **Success:** it replaces `req.body`, `req.params` and `req.query` with the parsed values (coerced, defaulted, unknown keys stripped) and calls `next()`.
- **Failure:** it collects the issues from every part (so all bad fields are reported at once) and passes a `ValidationError` (`server/src/lib/app-error.ts`) to the error handler. The controller never runs.

Express 5 makes `req.query` a read-only getter, so `validate` can't assign it. It replaces `params` and `query` with `Object.defineProperty` on the request and assigns `req.body` normally. Controllers read the parsed values and cast them to the schema's `z.infer` type (`req.query as ListPostsQuery`); the cast is safe because `validate` ran first.

Query strings arrive as text, so query schemas coerce: `z.coerce.number()` for numbers, and `z.stringbool({ truthy: ['true'], falsy: ['false'] })` for booleans. Never use `z.coerce.boolean()`: it turns `"false"` into `true`.

Controllers only ever see parsed, typed input. They don't re-validate or read unparsed fields.

### Shared schemas

```ts
// shared/src/validators/post.ts
export const updatePostSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED']).optional(),
});

export type UpdatePostInput = z.infer<typeof updatePostSchema>;
```

- The server's `validate` middleware and the admin forms (react-hook-form with `zodResolver`) import the same schema.
- Input types come from `z.infer`, never written by hand.
- Schemas check shape and format. Rules that need the database, such as "the slug is taken", belong in services and return `409` (see [api.md](api.md#error-codes)).
- A cross-field rule that a partial `PATCH` can't check alone (both fields may not be in the body) is written once as a function returning `ValidationIssue[]` and run twice: inside the create schema, and by the service on the stored row merged with the change, throwing `ValidationError` so it looks like any other `400`. Example: `experienceYearIssues` in `shared/src/validators/admin-profile.ts`.

Client-side validation is for fast feedback only. The server always validates again.

### Validation error response

`400`, with one `details` entry per failing field:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request",
    "details": [
      { "path": ["title"], "message": "Title is required" },
      { "path": ["slug"], "message": "Use lowercase letters, numbers and dashes" }
    ]
  }
}
```

`details` is built from the Zod issues, keeping only `path` and `message`. The type is shared:

```ts
// shared/src/api.ts
export interface ValidationIssue {
  path: (string | number)[];
  message: string;
}
```

Messages are written for the person filling in the form. Set them in the schema (`z.string().min(1, 'Title is required')`), not in the client.

### Rendering validation errors on the client

The client maps each issue to its field with react-hook-form's `setError`, so the message shows inline next to the field:

```ts
for (const issue of error.details ?? []) {
  setError(issue.path.join('.') as FieldPath<UpdatePostInput>, { message: issue.message });
}
```

An issue whose path matches no field (or has an empty path) is shown as a form-level message above the submit button.

## Error handling on the server

### Expected errors: `AppError`

Services throw `AppError(status, code, message, details?)` for failures they expect: not found, conflict, locked, forbidden. Its message is written to be safe to show the client. The optional `details` (same shape as validation details) ties a conflict to a form field, e.g. `409 CATEGORY_EXISTS` with `[{ path: ['name'], message }]`, so the client shows it under that field.

```ts
throw new AppError(404, 'POST_NOT_FOUND', 'Post not found');
```

### The error handler

One Express error-handling middleware, registered after all routes, turns every error into the error response:

| Error                              | Status | Response `code` / `message`                    |
| ---------------------------------- | ------ | ---------------------------------------------- |
| Validation error from `validate`   | 400    | `VALIDATION_ERROR`, with `details`             |
| `AppError`                         | its own | its own `code` and `message`, plus `details` when set |
| Prisma `P2002` (unique constraint) | 409    | `CONFLICT`, generic message                    |
| Prisma `P2025` (record not found)  | 404    | `RECORD_NOT_FOUND`, generic message            |
| Malformed JSON body                | 400    | `VALIDATION_ERROR`, generic message            |
| Anything else                      | 500    | `INTERNAL_ERROR`, "Something went wrong"       |

Unknown routes get `404 NOT_FOUND` from a catch-all handler registered just before the error handler.

The server uses Express 5, which forwards rejected promises from `async` handlers to the error handler, so controllers don't need `try` / `catch`.

### What is sent and what is logged

| Sent to the client                                | Logged on the server                                             |
| ------------------------------------------------- | ---------------------------------------------------------------- |
| `code` and a safe `message`                       | Full error: message, stack, cause, Prisma code and meta          |
| `details` for validation errors only              | Request: method, path, route params, request id, owner id if logged in |
| Never: raw messages, stack traces, SQL, Prisma meta, file paths | Never: passwords, tokens, cookies, full request bodies of auth routes |

- Expected errors (`4xx`) are logged at a lower level without the stack. Unexpected errors (`5xx`) are logged in full.
- Logger and log format: TBD. A request id ties a client report to the log entry; whether it is returned in a header (e.g. `X-Request-Id`) is TBD.
- The behaviour is the same in development and production. Read the details in the server log, not the response.

## Error handling on the client

- The API client checks `success` and throws a typed `ApiError` carrying `status`, `code`, `message` and `details`.
- **400 with `details`:** shown inline on the form fields (see above).
- **401 on an admin request:** refresh once, then show the password page (see [auth.md](auth.md#client-side-role-check-ux-only)).
- **Other 4xx:** show the server's `message`, which is safe by design, in a toast or inline.
- **500 or network failure:** show a generic message with a retry option.
- Rendering errors are caught by a React error boundary that shows a fallback instead of a blank page.
