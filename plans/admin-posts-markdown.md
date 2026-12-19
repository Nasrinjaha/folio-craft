# Markdown block + Import .md

## Context
The owner writes some posts in Markdown. The editor can only build posts block by block (paragraph, heading, code, quote, image), and nothing renders Markdown. This change adds:
1. A **Markdown** block (`MD`): the owner types Markdown in it, and the public page renders it safely.
2. An **Import .md** button: reads a local `.md` file in the browser, turns it into blocks and **appends** them to the body. Post fields (title, slug, excerpt…) are left alone. Images in the file are skipped and listed.

## Goal
The owner can write or paste Markdown into a post and see it formatted on the public post page and in the preview. The owner can also fill a post body from an existing `.md` file without retyping it.

## Docs referenced
- docs/architecture.md: client code under `client/src/admin/...` (admin bundle) and `client/src/components/post/` (public renderer); shared types and validators in `shared/src`.
- docs/database.md: `BlockType` enum and the `post_block` CHECKs. `MD` behaves like `H2`/`PRE`/`QUOTE`: `content` required, no `media_id`, no `rich`. The existing CHECKs already cover it.
- docs/api.md: `blocks` rules for `POST/PATCH /admin/posts` and `PUT /admin/posts/:id/blocks`. `MD` is added to the text-block rules (`content` ≤ 10 000). No new routes.
- docs/security.md: stored content is never rendered as HTML. The MD renderer must keep that rule: no raw HTML, safe link protocols only, no images.
- docs/admin.md: post editor body and actions. Adds the Markdown block and the Import action.
- docs/ui.md: `block-renderer.tsx` mapping and prose styles (still provisional).
- docs/coding-standards.md and the vercel-react-best-practices skill: lazy-load heavy libraries so the posts list and the public pages without MD blocks don't download them.

## Database
- `server/prisma/schema.prisma`: add `MD` to `enum BlockType`.
- New migration `server/prisma/migrations/<ts>_post_block_md/migration.sql`: `ALTER TYPE "BlockType" ADD VALUE 'MD';`. No CHECK changes: `post_block_content_required` and `post_block_media_iff_image` already give MD the right rules, and so does `post_block_rich_paragraph_only`.
- Run `prisma generate`; also migrate the `_test` database.

## Shared
| File | Change |
| ---- | ------ |
| `shared/src/posts.ts` | `BlockType` gains `'MD'`. |
| `shared/src/validators/admin-posts.ts` | `textBlock` accepts `'MD'`; add `textBlock('MD')` to `blockInputSchema`; error text becomes "P, H2, PRE, QUOTE, MD or IMAGE". |

## Server
| File | Create / Change | What |
| ---- | --------------- | ---- |
| `server/prisma/schema.prisma` + migration | Change / Create | As above. |
| `server/src/generated/prisma/*` | Regenerate | `prisma generate`. |
| `server/prisma/seed.ts` | Change | Optional: one MD block (a list) in a demo post. |

The services and selects need no change: blocks are already stored generically (`blockType`, `content`).

## Client
New dependencies (check current docs with Context7 first): `react-markdown` and `remark-gfm` (rendering), `mdast-util-from-markdown`, `mdast-util-gfm` and `micromark-extension-gfm` (import parsing; the same micromark core react-markdown already uses).

| File | Create / Change | What |
| ---- | --------------- | ---- |
| `client/src/components/post/markdown-block.tsx` | Create | `MarkdownBlock({ content })`: `react-markdown` + `remark-gfm`. Raw HTML is never rendered (`skipHtml`, no `rehype-raw`). `urlTransform` keeps only `http:`, `https:` and `mailto:` links (anything else → no href). `img` is disallowed. `h1`/`h2` inside it render as `<h3>` so the page keeps one `h1` and the Heading blocks stay the section level. External links get `rel="noopener noreferrer"`. Provisional prose styles: lists, tables, inline code, code fences (same look as `PRE`), blockquote (same as `QUOTE`). |
| `client/src/components/post/block-renderer.tsx` | Change | `case 'MD'`: `React.lazy` `MarkdownBlock` inside `Suspense`. The fallback shows the raw text with `whitespace-pre-wrap`, so pages without MD blocks never load the library. |
| `client/src/lib/normalize.ts` | Change | Add `'MD'` to `BLOCK_TYPES` (otherwise the public page drops MD blocks). |
| `client/src/admin/components/posts/block-editor.tsx` | Change | `BLOCK_META.MD = { label: 'Markdown', icon: FileText, placeholder: 'Write Markdown: lists, tables, **bold**…' }`; add `'MD'` to `TEXT_TYPES` (the Add button appears automatically); monospace textarea like `PRE`, with no spellcheck. Add an **Import .md** button to the Add bar (an `Upload` icon and a hidden `<input type="file" accept=".md,.markdown,text/markdown">`). |
| `client/src/admin/lib/markdown-import.ts` | Create | `markdownToBlocks(source): { blocks, skippedImages, skipped }`, loaded with a dynamic `import()` only when a file is chosen. Strips leading YAML front matter (ignored, because fields aren't filled). Parses to mdast with GFM and maps top-level nodes: `#`/`##` → `H2`; `###`+ → `MD` (keeps the level); paragraph → `P` with `rich` (text, **strong**→bold, *emphasis*→italic, `inlineCode`→code, link→link if `http(s)`/`mailto`, otherwise plain text; nested marks combined; `break`→space; strikethrough keeps its text); code fence → `PRE` (the code only); blockquote → `QUOTE` (plain text of its children); list / table → `MD` (the source sliced by node position, so the Markdown is kept exactly); thematic break → skipped; images (block or inline) → skipped, URL + alt recorded; raw HTML → skipped and counted. Empty results are dropped. Pure function, no React. |
| `client/src/admin/components/posts/block-editor.tsx` (import handler) | Change | On a file: reject anything that isn't `.md`/`.markdown` or is over 1 MB (toast). Read it with `file.text()`, call `markdownToBlocks`. If the body is just the single empty paragraph a new post starts with, replace it; otherwise `append` after the existing blocks (`useFieldArray`). If existing + imported > `BLOCKS_MAX` (200), import nothing and show a toast. A block over 10 000 characters is imported anyway and then fails validation inline on save, as usual. Success toast: "Imported N blocks". When images were skipped, a dismissible notice under the Add bar lists them ("Add these from the media library: alt — url"). The form stays unsaved until Save. |
| `client/src/admin/lib/post-form.ts` | Change | `toFormValues`: widen the text-block cast to include `'MD'`. |
| `client/src/admin/components/posts/post-preview-dialog.tsx` | None expected | It already uses `BlockRenderer`; check it shows MD blocks. |
| `client/src/pages/dev/components-page.tsx` | Change | Add a `MarkdownBlock` sample (list, table, link, code). |

## Docs to update
- `docs/database.md`: enum list and block table (`MD`: Markdown, content required, no media, no rich).
- `docs/database-setup.md`: the enum in the full schema listing.
- `docs/api.md`: block rules mention `MD`.
- `docs/admin.md`: Body and Blocks bullets (Markdown block) and a new **Import .md** bullet (mapping, append, skipped images, limits).
- `docs/ui.md`: renderer mapping (`MD` → `MarkdownBlock`, lazy) and the provisional prose styles.
- `docs/security.md`: the Markdown exception: rendered via `react-markdown` with no raw HTML, safe URL protocols only, no images, and still no `dangerouslySetInnerHTML`.

## Open questions
- `plans/admin-posts.md` already holds the admin-posts plan. Save this one as `plans/admin-posts-markdown.md` (recommended) or append it to the existing file.
- Headings: only `H2` exists natively, so `#` and `##` both become Heading blocks. Deeper headings stay inside Markdown blocks.

## QA Scenarios
1. **Happy path (block):** Editor → Add → Markdown, type `- one\n- two\n\n| a | b |\n|---|---|\n| 1 | 2 |`, Save, open `/blog/<slug>` → a bulleted list and a table render; Preview shows the same.
2. **Happy path (import):** On a post with 3 blocks, Import a file with `# Title`, a paragraph with **bold** and a [link](https://example.com), a ```` ``` ```` fence, `> quote`, a list and `![cat](https://x/cat.png)` → 5 blocks appended (H2, P with bold and link marks, PRE, QUOTE, MD). A notice lists `cat — https://x/cat.png`. Nothing is saved until Save.
3. **Security:** An MD block with `<script>alert(1)</script>`, `[x](javascript:alert(1))` and `![i](https://evil/x.png)` → saves (it's text), but the public page shows no script, a link with no `href`, and no image request.
4. **Validation:** An empty MD block → Save shows "Write something or remove this block" under it (`400 VALIDATION_ERROR`, `blocks.N.content` from the server if it bypasses the client); an 11 000-character MD block → "A block can be at most 10000 characters".
5. **Limits / edge:** Importing a `.txt` or a 2 MB file → toast, nothing changes. Importing into a post with 195 blocks a file that yields 10 → toast "A post can have at most 200 blocks", nothing appended. A new post (one empty paragraph) → the import replaces that paragraph.
6. **Auth / role:** `PUT /api/v1/admin/posts/:id/blocks` with an MD block and no session → `401`. A public `GET /api/v1/posts/<draft-slug>` with MD blocks → `404 POST_NOT_FOUND`.

## Verification
- `npm run typecheck` and `npm test` in client, server and shared; `prisma migrate dev` on the dev and `_test` databases.
- Unit tests for `markdownToBlocks` (mapping, nested marks, unsafe links, images skipped, front matter stripped) and for MD in `blockInputSchema`; a Supertest case saving an MD block.
- Manual: run the scenarios above in the dev server. In the network tab, check that `react-markdown` loads only on a post page with an MD block and that the import parser loads only after choosing a file.
