// Public posts: only ever PUBLISHED rows (see docs/database.md#public-access).
import type { ListPostsQuery, PaginationMeta, PostCard, PostDetail } from '@my-portfolio/shared';

import type { Prisma } from '../generated/prisma/client.js';
import { AppError } from '../lib/app-error.js';
import { prisma } from '../lib/prisma.js';
import { postCardSelect, postDetailSelect, toPostCard, toPostDetail } from './post-selects.js';

const RELATED_LIMIT = 3;

// Dates are calendar days and often tie, so the id keeps the order stable.
const newestFirst = [
  { publishedAt: 'desc' },
  { id: 'desc' },
] satisfies Prisma.PostOrderByWithRelationInput[];

export interface PostList {
  posts: PostCard[];
  meta: PaginationMeta;
}

function postNotFound(): AppError {
  // Same response for a missing slug and a draft, so drafts can't be discovered.
  return new AppError(404, 'POST_NOT_FOUND', 'Post not found');
}

export async function listPublishedPosts(query: ListPostsQuery): Promise<PostList> {
  const { type, category, featured, page, limit } = query;

  const where: Prisma.PostWhereInput = {
    status: 'PUBLISHED',
    ...(type && { postType: type }),
    ...(featured !== undefined && { isFeatured: featured }),
    ...(category && { category: { name: { equals: category, mode: 'insensitive' } } }),
  };

  const [rows, total] = await Promise.all([
    prisma.post.findMany({
      where,
      select: postCardSelect,
      orderBy: newestFirst,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.post.count({ where }),
  ]);

  return { posts: rows.map(toPostCard), meta: { page, limit, total } };
}

export async function getPublishedPost(slug: string): Promise<PostDetail> {
  const row = await prisma.post.findFirst({
    where: { slug, status: 'PUBLISHED' },
    select: postDetailSelect,
  });

  if (!row) throw postNotFound();
  return toPostDetail(row);
}

export async function getRelatedPosts(slug: string): Promise<PostCard[]> {
  const current = await prisma.post.findFirst({
    where: { slug, status: 'PUBLISHED' },
    select: { id: true, postType: true },
  });

  if (!current) throw postNotFound();

  const rows = await prisma.post.findMany({
    where: { status: 'PUBLISHED', postType: current.postType, id: { not: current.id } },
    select: postCardSelect,
    orderBy: newestFirst,
    take: RELATED_LIMIT,
  });

  return rows.map(toPostCard);
}
