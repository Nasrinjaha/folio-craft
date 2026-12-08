---
name: plan-feature
description: Plan a new feature before any code is written. Use at the start of every new feature, or whenever the user starts planning, scoping, designing or breaking down a feature, page, endpoint or change ("let's add…", "I want to build…", "plan…", "how should we implement…", "scope out…") and no approved plan exists yet. Enters Plan Mode, produces a short technical plan of server and client file changes grounded in /docs, with QA scenarios, waits for explicit approval, then saves the plan to ./plans/<current-branch>.md.
---

# Plan a feature

Produce a short technical plan for a new feature and get explicit approval before writing any code.

## Rules

- **No code until the plan is approved.** Don't create, edit or delete project files while planning. Reading files and running read-only commands is fine.
- The plan follows the project's conventions in `/docs`. Where the feature needs something the docs don't cover, or conflicts with them, say so in the plan instead of silently deviating.
- Keep it short: a plan the user can review in a minute or two.

## Steps

### 1. Enter Plan Mode

Call `EnterPlanMode` (load it with `ToolSearch` `select:EnterPlanMode` if it isn't loaded). If Plan Mode is already on, continue.

### 2. Understand the feature

If the request is too vague to plan (unclear goal, who uses it, or what data it touches), ask up to three focused questions with `AskUserQuestion`. Otherwise go straight on.

### 3. Read the docs

Always read:

- `docs/architecture.md`: folder layout and naming
- `docs/database.md`: data model, constraints, indexes
- `docs/api.md`: route conventions, response shape, error codes

Then read the docs for the feature's area, using the Project Docs list in `CLAUDE.md`. For example:

| Feature touches                         | Also read                                           |
| --------------------------------------- | --------------------------------------------------- |
| Pages or components                     | `docs/ui.md`, plus the `vercel-react-best-practices` skill ("This project" section) for code splitting and data loading |
| The admin area                          | `docs/admin.md`                                     |
| Login, sessions, cookies, admin routes  | `docs/auth.md`                                      |
| Request input or forms                  | `docs/errors-and-validation.md`                     |
| Env variables, public routes, rendering stored content | `docs/security.md`                   |
| Any code                                | `docs/coding-standards.md`                          |

Look at the existing code the feature will touch, so the file list names real paths.

### 4. Write the plan

Use this structure:

```markdown
# <Feature name>

## Goal
One or two sentences: what the feature does and for whom.

## Docs referenced
- docs/architecture.md: <what it decides for this feature>
- docs/database.md: <...>
- docs/api.md: <...>
- docs/<area>.md: <...>

## Database
Schema changes, migrations and hand-written constraints or indexes. "None" if none.

## Shared
New or changed Zod schemas in shared/src/validators and shared types.

## Server
| File | Create / Change | What |
| ---- | --------------- | ---- |
| server/src/routes/... | Create | ... |

## Client
| File | Create / Change | What |
| ---- | --------------- | ---- |
| client/src/pages/... | Create | ... |

## Open questions
Decisions the user needs to make, conflicts with /docs, and docs that will need updating. "None" if none.

## QA Scenarios
1. **Happy path:** <what the user does> → <what should happen>
2. **Auth boundary:** ...
3. **Role boundary:** ...
4. **Validation:** ...
5. **Edge case:** ...
```

### QA Scenarios

Write 3 to 6 concrete scenarios, one line each: what the user does, and what should happen. Cover, where they apply:

- **Happy path:** the main flow works end to end.
- **Auth boundary:** a logged-out or expired-session request to a protected route gets `401` and the admin UI shows the password page.
- **Role boundary:** a public visitor vs the admin owner. This site has no customer accounts: the only role is `ADMIN`. Check that public routes never return drafts or admin-only fields, and that admin routes reject anyone without a valid admin session.
- **Validation:** invalid input gets `400 VALIDATION_ERROR` with inline field errors.
- **Edge case:** empty states, duplicates (`409`), deleting something still in use, limits, concurrent edits.

Use real values (routes, field names, status codes) rather than general statements.

### 5. Get approval

Present the plan with `ExitPlanMode`. Wait for the user to approve it explicitly.

- If the user asks for changes, revise the plan and present it again.
- Don't treat silence or an unrelated reply as approval.

### 6. Save the approved plan

Once the plan is approved, before handing off to implementation:

1. Run `git branch --show-current` to get the branch name.
   - If the output is empty (detached HEAD), ask the user what to name the file.
   - A branch name with slashes (e.g. `feature/blog-search`) becomes nested folders: `plans/feature/blog-search.md`.
2. Write the approved plan, exactly as approved, to `./plans/<branch>.md`, creating folders as needed. If the file already exists, show the user and ask whether to overwrite it or add a suffix.
3. Tell the user the path. If they asked to proceed, hand off to the `create-feature` skill to build it.
