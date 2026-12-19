# Admin post management (API + admin UI)

## Context
Posts can only be read publicly; the owner has no way to write, edit, publish or delete them, and `<admin>/posts` is a placeholder. This adds the admin post API (list, create, read, update incl. publish, delete, replace blocks) and the admin Posts list + Post editor with a drag-and-drop block editor, MediaPicker images, a Preview using the public `BlockRenderer`, and an unsaved-changes guard. It builds on the categories (`/admin/categories`) and media (`MediaPicker`) branches.

## Goal
The owner lists all posts (drafts included), filters and searches them, and writes, edits, publishes, unpublishes, previews and deletes blog posts and journal entries, without ever saving a post that breaks the database rules.

## Docs referenced
- docs/database.md: `Post` fields; `slug` unique; `publishedAt` is a `DATE`, **null while DRAFT**, CHECK `published_at IS NOT NULL` when PUBLISHED; CHECKs location journal-only, featured blog-only, read time > 0; composite FK `(category_id, post_type) → category (id, section)`; `PostBlock` (`position` unique per post, IMAGE ⇔ `mediaId`, content required unless IMAGE, media `RESTRICT`); **every post has ≥ 1 block, and a post and its blocks are written in one transaction** (#transactions); admin queries are owner-scoped.
- docs/api.md: the admin Posts routes and the `PUT …/blocks` example (≥ 1 block, positions from array order); `SLUG_TAKEN` 409, `POST_NOT_FOUND`, `VALIDATION_ERROR`; "Every query is scoped to the logged-in owner".
- docs/admin.md (Posts list, Post editor): table columns, filters, row actions, empty states; editor fields/body/actions; new post starts with one empty paragraph; the last block can't be removed; Preview uses the public components; 404 "This post doesn't exist"; save failure keeps the form.
- docs/errors-and-validation.md: the same Zod schema on the route and in react-hook-form (`zodResolver`); server `details` → `setError` inline.
- docs/ui.md: shadcn Form + react-hook-form; Table/Tabs/Dialog/Badge; Sonner toasts; confirm dialog before delete; warning when leaving with unsaved changes.
- docs/security.md: stored text is rendered only as JSX children (the BlockRenderer already does this).
- docs/architecture.md, coding-standards.md, vercel-react-best-practices: admin code in `client/src/admin/`, TanStack Query, no barrels, admin-only deps stay in the lazy chunk.

## Decisions (call out)
- **Unpublish clears `publishedAt`** (back to `null`), matching database.md "null while DRAFT". Republishing sets today's date. Publishing a post with an empty `publishedAt` sets it to today (server date, `YYYY-MM-DD`).
- **Docs conflict → resolved toward the docs' transaction rule:** your spec says POST creates a DRAFT and blocks go through `PUT …/blocks`; the docs say a post never exists without a block and is saved with its blocks in one transaction. So: `POST` takes the fields **and** `blocks` (≥ 1) and creates a DRAFT in one transaction; `PATCH` takes the fields and an **optional `blocks`**, writing both in one transaction (the editor uses this, so one Save = one transaction); `PUT …/blocks` exists as specified for block-only replacement.
- **New dependencies (client only, admin chunk):** `react-hook-form` + `@hookform/resolvers` (already named by the docs) and `@dnd-kit/core` + `@dnd-kit/sortable` + `@dnd-kit/utilities` for accessible drag and drop (keyboard sorting included). Move up/down buttons are added as well.

## Database
**None.** The existing schema, CHECKs and composite FK cover every rule; the service maps their violations to clear 400/409s as a backstop.

## Shared
| File | What |
| ---- | ---- |
| shared/src/validators/admin-posts.ts (Create) | `slugSchema` (1–120, `^[a-z0-9]+(-[a-z0-9]+)*$`, "Use lowercase letters, numbers and single dashes"). `slugify(title)` helper (NFKD, strip accents, lowercase, non-alnum → `-`, trim, ≤ 120). `blockInputSchema` = discriminated union on `blockType`: P/H2/PRE/QUOTE `{ content: 1–10 000 chars, mediaId absent }`, IMAGE `{ mediaId: positive int, content: caption ≤ 300 or '' → null }`. `blocksSchema` (1–200 items). `postFieldsSchema` { title 1–160, slug, postType, categoryId, excerpt 1–300, readTimeMin 1–120, location ≤ 120 nullable, isFeatured, coverMediaId nullable } with `superRefine`: location only if JOURNAL, isFeatured only if BLOG (errors on those fields). `createPostBodySchema` = fields + `blocks`. `updatePostBodySchema` = partial fields + `status?` + `blocks?` (at least one key). `replaceBlocksBodySchema` = `{ blocks }`. `listAdminPostsQuerySchema` { status?, type?, categoryId?, q? (trimmed ≤ 100), page, limit 1–50 default 20 }. `postIdParamsSchema`. |
| shared/src/admin-posts.ts (Create) | `AdminPostListItem` { id, title, slug, postType, status, publishedAt, isFeatured, category {id,name}, updatedAt }. `AdminPostDetail` (all fields + `cover: AdminMediaRef \| null` + `blocks: AdminPostBlock[]`), `AdminPostBlock` { id, position, blockType, content, media: { id, secureUrl, width, height, altText } \| null }. |
| shared/src/index.ts | Export both. |

## Server
| File | Create / Change | What |
| ---- | --------------- | ---- |
| server/src/services/admin-posts.ts | Create | All queries `where: { ownerId }` (from `req.owner`). **list**: filters + `title contains q (insensitive)`, order `updatedAt desc, id desc`, `count` in parallel. **get**: with blocks (ordered) + media + cover; missing/foreign → 404 `POST_NOT_FOUND`. **create**: check category exists with `section === postType` (else 400 on `categoryId` "Pick a {Blog/Journal} category"), media ids exist (400 on the block/cover), then one `$transaction`: post (DRAFT, `publishedAt: null`) + `createMany` blocks with positions 0..n. **update**: load current, merge, re-run the cross-field rules on the merged post (location/featured vs type, category section vs type; changing `postType` therefore requires a matching `categoryId`, and clears featured/location as needed is **not** done silently: it's a 400), status rules (PUBLISHED → `publishedAt ??= today`; DRAFT → `null`), then one `$transaction`: update + (if `blocks`) `deleteMany` + `createMany`. **replaceBlocks**: same transaction helper. **delete**: `deleteMany where {id, ownerId}`; 0 → 404 (blocks cascade). Error mapping: P2002 on slug → **409 `SLUG_TAKEN`** with `details` on `slug`; P2003 (category/media vanished) → 400; P2025 → 404. |
| server/src/controllers/admin-posts.ts | Create | list (data + meta), get, post (201), patch, delete (`{ deleted: true }`), putBlocks (returns blocks). |
| server/src/routes/admin/posts.ts | Create (Write → hook) | `router.use(requireAdmin)`; GET `/`, GET `/:id`; POST `/`, PATCH `/:id`, DELETE `/:id`, PUT `/:id/blocks` with `requireCsrf` + `validate`. |
| server/src/routes/admin/index.ts | Change (Edit) | Mount `/posts`. |
| server/src/services/post-selects.ts | Reuse | Media select helpers for block/cover media. |

## Client (admin chunk)
| File | Create / Change | What |
| ---- | --------------- | ---- |
| client/package.json | Change | Add the deps above. |
| client/src/components/ui/form.tsx, switch.tsx, select.tsx (as needed) | Create | shadcn (base-ui) via CLI, no overwrites; restyled with tokens at use. |
| client/src/admin/hooks/use-admin-posts.ts | Create | `useAdminPosts(filters)` (key `['admin','posts',filters]`, `placeholderData: keepPreviousData`), `useAdminPost(id)`, `useCreatePost`, `useUpdatePost`, `useDeletePost`, `useSetPostStatus`; toasts on success/failure; invalidate `['admin','posts']` + `['admin','categories']` (counts). `postErrorMessage`, `applyServerErrors(form, error)` (details → `setError`). |
| client/src/admin/pages/posts-page.tsx | Create | Header + "New post"; filters (Status / Type pills, Category select filtered by type, debounced search `q`), all in the URL (`useSearchParams`); table: Title (link to editor), Type, Category, Status badge (Draft/Published, written out), Published date, Featured (Yes/—); row actions Edit, Publish/Unpublish, Delete (ConfirmDialog). Pagination with the existing `Pagination`. Empty: "No posts yet" + New post; filtered: "No posts match these filters" + Clear filters. Skeleton + ErrorState. |
| client/src/admin/pages/post-editor-page.tsx | Create | Routes `posts/new` and `posts/:id`. Loads the post (404 → "This post doesn't exist" + back link). react-hook-form + `zodResolver(createPostBodySchema)` and `useFieldArray` for blocks. Layout: main column (title, slug, excerpt, blocks) + side panel (status, type, category, read time, location/featured, cover). Sticky action bar: **Save draft**, **Publish** / **Unpublish**, **Preview**, **Delete** (existing only). |
| client/src/admin/components/posts/post-fields.tsx | Create | Title; **slug auto-generated from the title** with `slugify` until the owner edits the slug (then it stops following; a "Reset from title" link); `SLUG_TAKEN` shown under the slug. Type (segmented), category select filtered by type (changing type clears an incompatible category, and clears location or featured), excerpt (counter), read time, location (journal only), featured switch (blog only), cover via `MediaPicker` (preview + Change/Remove). |
| client/src/admin/components/posts/block-editor.tsx | Create | `@dnd-kit/sortable` list with a drag handle and keyboard sorting, plus move up/down buttons; "Add block" menu (Paragraph, Heading, Code, Quote, Image); per type: textarea (auto-grow; monospace for PRE), IMAGE = MediaPicker thumbnail + caption input; remove button disabled on the last block ("A post needs at least one block"); inline errors per block from the schema/server (`blocks.N.content`). New posts start with one empty paragraph. |
| client/src/admin/components/posts/post-preview-dialog.tsx | Create | Full-screen dialog rendering the **unsaved** form values with the public `PostHeader`, `PostCover` and `BlockRenderer` (same components as `/posts/:slug`); a "Draft preview" banner. |
| client/src/admin/hooks/use-unsaved-changes.ts | Create | When `formState.isDirty` and not saving: React Router `useBlocker` (in-app navigation → ConfirmDialog "Leave without saving?") + `beforeunload` (reload/close). |
| client/src/admin/admin-app.tsx | Change | `posts`, `posts/new`, `posts/:id` routes; remove the Posts placeholder. |

## Docs to update
api.md (admin posts: query params incl. `q`/`categoryId`, request bodies, `blocks` on POST/PATCH, publish/unpublish rule, SLUG_TAKEN details, responses), admin.md (built files, decisions), database.md (publishedAt cleared on unpublish), ui.md (Form/Switch/Select, block editor, DnD), architecture.md (`admin/components/posts`), coding-standards.md (new deps).

## Open questions
- **Unpublish clears the date** (chosen, per database.md). If you'd rather keep the original date, say so.
- **POST with blocks / PATCH with optional blocks** deviates from your "POST creates a DRAFT" wording only by also taking the first blocks, so a post never exists without one (docs). `PUT …/blocks` stays.
- **Editing `publishedAt` by hand** (back-dating) isn't in scope.
- **Owner scoping:** there's one owner, but every admin post query still filters by `ownerId` as api.md requires.

## QA Scenarios
1. **Happy path:** `<admin>/posts/new` → title "My Trip" → slug `my-trip` fills in → Journal, category "Travel", location "Kyoto, Japan", one paragraph → Save draft → toast, URL becomes `/posts/12`, table shows Draft with no date → Publish → status Published, `publishedAt` = today, visible on `/about` journal and `/posts/my-trip`; Unpublish → Draft, date cleared, public `/posts/my-trip` → 404.
2. **Auth:** `GET /api/v1/admin/posts` without cookies → 401; `PATCH` without `X-CSRF-Token` → 403; public `/api/v1/posts` never shows drafts.
3. **Validation:** empty title → inline, no request; slug `My Trip` → 400 on slug; `location` on a BLOG → 400 on `location`; `isFeatured: true` on JOURNAL → 400; a Blog category on a JOURNAL post → 400 on `categoryId`; IMAGE block without `mediaId` or a P block with `mediaId` → 400 on `blocks.N`; `blocks: []` → 400; `readTimeMin: 0` → 400.
4. **Conflicts:** a slug used by another post → 409 `SLUG_TAKEN` shown under the slug, form kept; delete a post → confirm → its blocks gone (cascade), its images remain in the library and can now be deleted.
5. **Blocks:** add 5 blocks of all types, drag the image to the top (also with keyboard: Space, arrows, Space), Save → reopen → same order, positions 0..4; remove all but one → the last remove button is disabled.
6. **Unsaved changes:** edit a field → click "Media" in the sidebar → "Leave without saving?" dialog; reload → browser warning; after Save, navigation is free. Preview shows the unsaved text exactly as the public post page renders it.

## Verification
`npm run typecheck`, `npm run lint`, `npm test -w server` + `-w client` (existing suites), `npm run build -w client` (react-hook-form/dnd-kit only in `admin-app-*.js`). Then walk QA 1–6 with both dev servers.

---

# Amendment: rich-text paragraphs (approved choices: inline only, Tiptap + JSON)

## Context
Everything above is built. The owner wants a rich-text editor for **paragraph blocks only** (H2, PRE, QUOTE and IMAGE stay as they are). Chosen: **inline formatting only** (bold, italic, inline code, links), edited with **Tiptap**, stored as **JSON**, rendered on the public site by mapping the JSON to React elements. So there is still no `dangerouslySetInnerHTML` and no HTML sanitizer.

## Format (shared, one source of truth)
`shared/src/rich-text.ts` (types) + `shared/src/validators/rich-text.ts` (schema + helpers):
- `RichParagraph = { type: 'doc', content: [{ type: 'paragraph', content?: RichText[] }] }`: **exactly one paragraph** per block (Enter doesn't split; a new paragraph is a new block).
- `RichText = { type: 'text', text: string (≥1), marks?: RichMark[] }`; `RichMark` = `bold` | `italic` | `code` | `link { attrs: { href } }`.
- `richParagraphSchema` (Zod, strict nodes; Tiptap's extra link attrs `target`/`rel`/`class` are accepted and **dropped** by a transform). `href` must be `http:`/`https:`/`mailto:` (same allow-list as `client/src/lib/links.ts` `safeExternalUrl`, ≤ 2 000 chars). Total text 1–10 000 chars, ≤ 1 000 text nodes, no duplicate marks.
- `richToPlainText(doc)` and `plainToRich(text)`.

## Database
Migration `server/prisma/migrations/20261219160000_post_block_rich/migration.sql` (hand-written, applied with `migrate deploy`): `ALTER TABLE post_block ADD COLUMN rich JSONB` + `CHECK (rich IS NULL OR block_type = 'P')` (`post_block_rich_paragraph_only`). Prisma: `rich Json?` on `PostBlock`. `content` stays NOT NULL for P: the server stores the plain text derived from `rich` in it (existing CHECK unchanged, seed unchanged, old plain-text paragraphs keep working).

## Shared / API
- `blockInputSchema` P branch: `{ blockType: 'P', rich: richParagraphSchema }`, **or** `{ blockType: 'P', content }` (plain, kept for API clients and the api.md example). `rich` on any other type → 400 on `blocks.N.rich`. An empty paragraph → "Write something or remove this block".
- `PostBlockItem` (public) and `AdminPostBlock` gain `rich: RichParagraph | null`.
- `services/admin-posts.ts` `writeBlocks`: P with rich → `rich` + `content = richToPlainText(rich)`. `post-selects.ts` and the admin select add `rich`.

## Public rendering
`client/src/components/post/rich-text.tsx`: maps nodes → `<strong>`, `<em>`, `<code>` (inline code style), `<a>` (href re-checked with `safeExternalUrl`, else plain text; external `target="_blank" rel="noopener noreferrer nofollow"`). Text is always a JSX child. `BlockRenderer` P: `rich ? <RichText> : content`. The admin Preview gets it for free (it already uses `BlockRenderer`).

## Admin editor
- Deps (client, admin only): `@tiptap/react`, `@tiptap/pm`, `@tiptap/core`, `@tiptap/extension-document`, `-paragraph`, `-text`, `-bold`, `-italic`, `-code`, `-link`, `@tiptap/extensions` (Placeholder, UndoRedo). No StarterKit (nothing beyond inline marks can be created).
- `client/src/admin/components/posts/rich-paragraph-editor.tsx`, **lazy-loaded** inside the block editor (`React.lazy` + a textarea-sized skeleton), so the Posts list doesn't load Tiptap. Custom `Document` with `content: 'paragraph'`. Toolbar: Bold (Ctrl+B), Italic (Ctrl+I), Code (Ctrl+E), Link / Remove link (a small inline URL field; invalid URL → inline error; `autolink` on paste for https). Buttons use `aria-pressed`. `onUpdate` → `setValue('blocks.N.rich', editor.getJSON(), { shouldDirty: true })`.
- `lib/post-form.ts`: P blocks load as `rich ?? plainToRich(content)`; new P blocks start with an empty doc.
- Reordering still works: each editor is keyed by the field id.

## Docs
security.md (replace the "rich text is TBD / DOMPurify" line with the JSON → React rule and the href allow-list), database.md (`rich` column + CHECK), api.md (P block shape, `rich` in responses), ui.md + admin.md (paragraph editor, toolbar, shortcuts), coding-standards.md (Tiptap deps, admin-only, lazy).

## QA (added)
7. Bold + italic + a link `https://example.com` in a paragraph → Save → reopen: same formatting; public `/posts/<slug>`: `<strong>`, `<em>`, `<a rel="noopener noreferrer nofollow">`; Preview matches.
8. `PUT …/blocks` with a link `javascript:alert(1)`, an unknown mark, a second paragraph node, or `rich` on an H2 → `400` on `blocks.N.rich…`; nothing is written.
9. Old seeded plain-text paragraphs still render publicly and open in the editor as unformatted text.
10. Build: Tiptap only in a lazy admin chunk, not in `index-*.js` and not in the posts-list path.
