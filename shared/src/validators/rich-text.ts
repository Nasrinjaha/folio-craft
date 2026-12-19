// The rich-text paragraph format (shared/src/rich-text.ts). The API validates every paragraph with
// this schema, so only these nodes and marks, and only safe link targets, are ever stored.
import { z } from 'zod';

import type { RichParagraph } from '../rich-text.js';

export const RICH_TEXT_MAX = 10_000;
export const RICH_LINK_MAX = 2_000;

/** Same allow-list as the client's safeExternalUrl (client/src/lib/links.ts). */
const SAFE_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

export function isSafeLinkHref(value: string): boolean {
  try {
    return SAFE_LINK_PROTOCOLS.has(new URL(value.trim()).protocol);
  } catch {
    return false;
  }
}

// Objects strip unknown keys, so Tiptap's extra link attributes (target, rel, class) are dropped.
const markSchema = z.discriminatedUnion(
  'type',
  [
    z.object({ type: z.literal('bold') }),
    z.object({ type: z.literal('italic') }),
    z.object({ type: z.literal('code') }),
    z.object({
      type: z.literal('link'),
      attrs: z.object({
        href: z
          .string({ error: 'A link needs an address' })
          .trim()
          .min(1, 'A link needs an address')
          .max(RICH_LINK_MAX, `A link can be at most ${RICH_LINK_MAX} characters`)
          .refine(isSafeLinkHref, 'Links must start with https://, http:// or mailto:'),
      }),
    }),
  ],
  { error: 'Only bold, italic, code and links are allowed' },
);

const textNodeSchema = z
  .object({
    type: z.literal('text', { error: 'Only text is allowed in a paragraph' }),
    text: z.string().min(1).max(RICH_TEXT_MAX),
    marks: z.array(markSchema).max(4).optional(),
  })
  .refine(
    (node) => new Set(node.marks?.map((mark) => mark.type)).size === (node.marks?.length ?? 0),
    { message: 'A formatting mark is repeated', path: ['marks'] },
  );

const paragraphSchema = z.object({
  type: z.literal('paragraph', { error: 'A paragraph block holds one paragraph' }),
  content: z.array(textNodeSchema).max(1_000, 'This paragraph is too complex').optional(),
});

export const richParagraphSchema = z
  .object({
    type: z.literal('doc', { error: 'Invalid rich text' }),
    content: z.tuple([paragraphSchema], { error: 'A paragraph block holds one paragraph' }),
  })
  .superRefine((doc, ctx) => {
    const text = richToPlainText(doc as RichParagraph);
    if (text.trim().length === 0) {
      ctx.addIssue({ code: 'custom', message: 'Write something or remove this block' });
    } else if (text.length > RICH_TEXT_MAX) {
      ctx.addIssue({
        code: 'custom',
        message: `A block can be at most ${RICH_TEXT_MAX} characters`,
      });
    }
  });

/** The paragraph's text without formatting (stored in post_block.content). */
export function richToPlainText(doc: RichParagraph): string {
  return (doc.content[0]?.content ?? []).map((node) => node.text).join('');
}

/** A plain-text paragraph as rich text, e.g. an old block opened in the editor. */
export function plainToRich(text: string | null | undefined): RichParagraph {
  return text
    ? { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] }
    : { type: 'doc', content: [{ type: 'paragraph' }] };
}
