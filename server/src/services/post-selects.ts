// The "post card" and "post detail" selects. Every public post route builds its response
// from these, so the list, detail and related routes always return the same fields.
import type { PostCard, PostDetail, RichParagraph } from '@my-portfolio/shared';

import type { Prisma } from '../generated/prisma/client.js';
import { mediaImageSelect, toMediaImage } from './media-select.js';

export const postCardSelect = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  postType: true,
  publishedAt: true,
  readTimeMin: true,
  isFeatured: true,
  location: true,
  category: { select: { id: true, name: true } },
  cover: { select: mediaImageSelect },
} satisfies Prisma.PostSelect;

export const postDetailSelect = {
  ...postCardSelect,
  blocks: {
    select: {
      id: true,
      blockType: true,
      content: true,
      rich: true,
      media: { select: mediaImageSelect },
    },
    orderBy: { position: 'asc' },
  },
} satisfies Prisma.PostSelect;

type PostCardRow = Prisma.PostGetPayload<{ select: typeof postCardSelect }>;
type PostDetailRow = Prisma.PostGetPayload<{ select: typeof postDetailSelect }>;

/** `published_at` is a DATE column: send the calendar date, not a midnight-UTC timestamp. */
function toDateString(date: Date | null): string {
  // A CHECK constraint guarantees a date on every PUBLISHED post, and public routes only
  // read published posts, so null here means the query is wrong.
  if (!date) {
    throw new Error('Published post without a publishedAt date');
  }
  return date.toISOString().slice(0, 10);
}

export function toPostCard(row: PostCardRow): PostCard {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    postType: row.postType,
    publishedAt: toDateString(row.publishedAt),
    readTimeMin: row.readTimeMin,
    isFeatured: row.isFeatured,
    location: row.location,
    category: { id: row.category.id, name: row.category.name },
    cover: toMediaImage(row.cover),
  };
}

export function toPostDetail(row: PostDetailRow): PostDetail {
  return {
    ...toPostCard(row),
    blocks: row.blocks.map((block) => ({
      id: block.id,
      blockType: block.blockType,
      content: block.content,
      // Validated on write; the client still re-checks link targets when rendering.
      rich: block.rich as RichParagraph | null,
      media: toMediaImage(block.media),
    })),
  };
}
