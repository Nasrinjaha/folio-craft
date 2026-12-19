# Admin dashboard

## Context
The admin's home (`<admin>`, the index route in `client/src/admin/admin-app.tsx`) is still an `AdminPlaceholderPage`. The owner lands there after logging in and sees nothing useful. This builds the dashboard: a single stats endpoint, then a page with stat cards, recent posts and quick actions. The requested stats shape differs from the sketch in `docs/api.md#stats` (`publishedPosts`, `drafts`, `journalEntries`, `activeSubscribers`) and `docs/admin.md#dashboard` (a separate posts call), so both docs are updated to match.

## Goal
After logging in, the owner sees how many blog posts and journal entries are published, how many drafts are waiting, how many people are subscribed and how many joined in the last 30 days. They can jump straight into their 5 most recently edited posts, or start a new blog post or journal entry, or upload an image.

## Docs referenced
- docs/architecture.md: routes → controllers → services; admin pages in `client/src/admin/pages`.
- docs/database.md: `Post` (`status`, `postType`, `ownerId`, index `(status, post_type, published_at)`), `Subscriber` (`isActive`, `subscribedAt`, `ownerId`).
- docs/api.md#stats: the route exists in the spec; its response is replaced by the shape below.
- docs/admin.md#dashboard: stat cards, recent posts linking to the editor, "Write your first post" empty state, an error with retry that leaves the rest of the page working.
- docs/auth.md: `requireAdmin` (`req.owner.id`); GET only, so no CSRF.
- docs/ui.md: `BentoCard` (`components/content/bento-card.tsx`: tones, icon chip, `action`), Badge, Button, Skeleton, ErrorState.
- docs/coding-standards.md and the React skill (`async-parallel`): independent counts run with `Promise.all`; TanStack Query on the client.

## Database
None. The counts are filtered by `ownerId` + `status`/`postType` (covered by the existing post index) and `ownerId` + `isActive`/`subscribedAt` on a small table.

## Shared
| File | Create / Change | What |
| ---- | --------------- | ---- |
| `shared/src/admin-stats.ts` | Create | `AdminStats`: `publishedBlogPosts`, `publishedJournalPosts`, `drafts` (both types), `activeSubscribers`, `newSubscribersLast30Days`, `recentPosts: AdminPostListItem[]` (≤ 5, any status). |
| `shared/src/index.ts` | Change | Export the type. |

No validators: the route takes no input.

## Server
| File | Create / Change | What |
| ---- | --------------- | ---- |
| `server/src/services/admin-posts.ts` | Change | Export the existing `listSelect` and `toListItem` (renamed `adminPostListSelect` / `toAdminPostListItem`), so recent posts are the same shape as the posts list. |
| `server/src/services/admin-stats.ts` | Create | `getAdminStats(ownerId)`: one `Promise.all` of six queries, every one filtered by `ownerId`. Published `BLOG` count, published `JOURNAL` count, `DRAFT` count, active-subscriber count, the count of sign-ups with `subscribedAt >= now − 30 days` (whether or not they're still active: it measures sign-ups), and `findMany` of 5 posts with `orderBy [{ updatedAt: 'desc' }, { id: 'desc' }]`. |
| `server/src/controllers/admin-stats.ts` | Create | `getStats` → `{ success: true, data }`. |
| `server/src/routes/admin/stats.ts` | Create | `requireAdmin`; `GET /`. |
| `server/src/routes/admin/index.ts` | Change | Mount `/stats`. |

## Client
| File | Create / Change | What |
| ---- | --------------- | ---- |
| `client/src/admin/hooks/use-admin-stats.ts` | Create | `useAdminStats()` (key `['admin', 'stats']`). The post and subscriber mutations already invalidate their own keys; they also invalidate this one, so the dashboard is fresh after any change. |
| `client/src/admin/pages/dashboard-page.tsx` | Create | **Quick actions** (always shown, even while loading or on error): "New blog post" → `posts/new`, "New journal entry" → `posts/new?type=journal`, "Upload image" → `media`. **Stat cards** on `BentoCard` in an auto-fit grid, each with an icon, a big number and a short label: published blog posts (blue), published journal entries (sky), drafts (steel, linking to `posts?status=draft`), active subscribers (white, linking to `subscribers?active=true`), new in the last 30 days (wash). **Recent posts** (a white BentoCard): title linking to `posts/:id`, a type + Draft/Published badge, and "Edited <date>"; "All posts" in the card's `action`. Loading: skeleton cards of the same size. Error: one `ErrorState` with retry in place of the stats and recent posts. Empty (no posts at all): zero counts and a "Write your first post" button in the recent-posts card. |
| `client/src/admin/pages/post-editor-page.tsx` | Change | A new post reads `?type=journal` and starts as `emptyPostValues('JOURNAL')` (`lib/post-form.ts` already takes the type). |
| `client/src/admin/hooks/use-admin-posts.ts`, `use-admin-subscribers.ts`, `use-media.ts` | Change | Also invalidate `['admin', 'stats']` on success. |
| `client/src/admin/admin-app.tsx` | Change | The index route renders `DashboardPage` instead of the placeholder. |

## Open questions
- Docs to update: `api.md#stats` (new response shape, owner scope, the 30-day rule), `admin.md#dashboard` (API: one call now, not a separate posts request; the Built row; quick actions; `?type=journal` on the editor), and `admin.md#post-editor` (the `?type=journal` start).
- "Recent posts" means **most recently edited** (`updatedAt`), not most recently published, so a draft you were just writing comes first. The card's label says "Recently edited".

## QA Scenarios
1. **Happy path:** Log in → `<admin>` calls `GET /api/v1/admin/stats` once (`200`). The cards show, for example, 21 blog posts, 12 journal entries, 4 drafts, 212 active subscribers and 9 new in 30 days. The newest edited draft is first in Recently edited; clicking it opens `<admin>/posts/:id`.
2. **Quick actions:** "New journal entry" opens `<admin>/posts/new?type=journal` with the Journal type already selected (and the location field showing); "New blog post" opens it as Blog; "Upload image" opens the media library.
3. **Freshness:** Publish a draft in the editor, go back to the dashboard → Drafts drops by 1 and published rises by 1 without a reload. Deactivate a subscriber → Active subscribers drops by 1.
4. **Auth boundary:** `GET /api/v1/admin/stats` with no session → `401`; with an expired access token the client refreshes once and retries; after a failed refresh the password page shows.
5. **Role boundary:** Stats and recent posts are scoped to `req.owner.id`. No public route exposes these counts, and draft titles only appear here.
6. **Edge cases:** A fresh install (no posts, no subscribers) → all zeros and "Write your first post" (to `posts/new`). The stats request fails → ErrorState with Retry in the stats area while Quick actions still work. A subscriber who signed up 31 days ago isn't counted in "new"; one who signed up 29 days ago and was deactivated is.

## Verification
- `npm run typecheck` and `npm run lint` across workspaces.
- Supertest against `my_portfolio_test`: seed posts of each type and status plus subscribers with `subscribedAt` either side of the 30-day line, then assert every count, the recent-post order and limit, and `401` without a session.
- Manual: the scenarios above in the dev server, including turning off the API to see the error state.
