-- Rich text for paragraph blocks (docs/database.md#post_block): Tiptap JSON with inline marks only.
-- `content` keeps the plain text of the paragraph, so the existing CHECKs and old rows still hold.
ALTER TABLE "post_block" ADD COLUMN "rich" JSONB;

ALTER TABLE "post_block"
  ADD CONSTRAINT post_block_rich_paragraph_only CHECK (rich IS NULL OR block_type = 'P');
