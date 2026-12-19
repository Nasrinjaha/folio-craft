-- Markdown blocks (docs/database.md#posts). The existing CHECKs already fit: content required, no
-- media, no rich text.
ALTER TYPE "BlockType" ADD VALUE 'MD';
