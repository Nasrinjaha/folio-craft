// Admin post management (docs/api.md#posts). Every query is scoped to the logged-in owner, and a
// post is always written together with its blocks in one transaction (docs/database.md#transactions).
import type {
  AdminMediaRef,
  AdminPostBlock,
  AdminPostDetail,
  AdminPostListItem,
  BlockInput,
  CreatePostInput,
  ListAdminPostsQuery,
  PaginationMeta,
  PostType,
  RichParagraph,
  UpdatePostInput,
  ValidationIssue,
} from '@my-portfolio/shared';

import { richToPlainText } from '@my-portfolio/shared';

import { Prisma } from '../generated/prisma/client.js';
import { AppError, ValidationError } from '../lib/app-error.js';
import { prisma } from '../lib/prisma.js';

type Tx = Prisma.TransactionClient;

const mediaRefSelect = {
  id: true,
  secureUrl: true,
  width: true,
  height: true,
  altText: true,
} satisfies Prisma.MediaSelect;

/** A post as the admin lists it (posts list, dashboard). */
export const adminPostListSelect = {
  id: true,
  title: true,
  slug: true,
  postType: true,
  status: true,
  publishedAt: true,
  isFeatured: true,
  updatedAt: true,
  category: { select: { id: true, name: true } },
} satisfies Prisma.PostSelect;

const blockSelect = {
  id: true,
  position: true,
  blockType: true,
  content: true,
  rich: true,
  media: { select: mediaRefSelect },
} satisfies Prisma.PostBlockSelect;

const detailSelect = {
  ...adminPostListSelect,
  excerpt: true,
  readTimeMin: true,
  location: true,
  cover: { select: mediaRefSelect },
  blocks: { select: blockSelect, orderBy: { position: 'asc' } },
} satisfies Prisma.PostSelect;

type ListRow = Prisma.PostGetPayload<{ select: typeof adminPostListSelect }>;
type DetailRow = Prisma.PostGetPayload<{ select: typeof detailSelect }>;
type BlockRow = Prisma.PostBlockGetPayload<{ select: typeof blockSelect }>;

const SECTION_LABEL: Record<PostType, string> = { BLOG: 'Blog', JOURNAL: 'Journal' };

/** `published_at` is a DATE: send the calendar day. */
function toDay(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null;
}

/** Today as a DATE value (UTC midnight of the server's calendar day). */
function today(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

function toMediaRef(media: AdminMediaRef | null): AdminMediaRef | null {
  return media ? { ...media } : null;
}

function toBlock(row: BlockRow): AdminPostBlock {
  return {
    id: row.id,
    position: row.position,
    blockType: row.blockType,
    content: row.content,
    // Validated by richParagraphSchema on every write.
    rich: row.rich as RichParagraph | null,
    media: toMediaRef(row.media),
  };
}

export function toAdminPostListItem(row: ListRow): AdminPostListItem {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    postType: row.postType,
    status: row.status,
    publishedAt: toDay(row.publishedAt),
    isFeatured: row.isFeatured,
    category: row.category,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toDetail(row: DetailRow): AdminPostDetail {
  return {
    ...toAdminPostListItem(row),
    excerpt: row.excerpt,
    readTimeMin: row.readTimeMin,
    location: row.location,
    cover: toMediaRef(row.cover),
    blocks: row.blocks.map(toBlock),
  };
}

function postNotFound(): AppError {
  return new AppError(404, 'POST_NOT_FOUND', 'Post not found');
}

function slugTaken(): AppError {
  const message = 'Another post already uses this slug';
  return new AppError(409, 'SLUG_TAKEN', message, [{ path: ['slug'], message }]);
}

function knownError(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

/** Turns database rule violations into the API's errors. */
function mapWriteError(error: unknown): unknown {
  if (knownError(error, 'P2002')) return slugTaken();
  // A category or image removed while the owner was editing.
  if (knownError(error, 'P2003')) {
    return new AppError(
      400,
      'VALIDATION_ERROR',
      'The category or an image no longer exists. Reload and try again.',
    );
  }
  if (knownError(error, 'P2025')) return postNotFound();
  return error;
}

// ─── Checks the schema can't do alone ───────────────────

interface TypeRuleInput {
  postType: PostType;
  categoryId: number;
  location: string | null;
  isFeatured: boolean;
  coverMediaId: number | null;
  blocks?: BlockInput[];
}

/** Category section, journal/blog-only fields and image ids, all reported per field. */
async function checkReferences(tx: Tx, post: TypeRuleInput): Promise<void> {
  const issues: ValidationIssue[] = [];

  if (post.postType === 'BLOG' && post.location) {
    issues.push({ path: ['location'], message: 'Location is only for journal posts' });
  }
  if (post.postType === 'JOURNAL' && post.isFeatured) {
    issues.push({ path: ['isFeatured'], message: 'Only blog posts can be featured' });
  }

  const category = await tx.category.findUnique({
    where: { id: post.categoryId },
    select: { section: true },
  });
  if (!category) {
    issues.push({ path: ['categoryId'], message: 'That category no longer exists' });
  } else if (category.section !== post.postType) {
    issues.push({
      path: ['categoryId'],
      message: `Pick a ${SECTION_LABEL[post.postType]} category`,
    });
  }

  const wanted = new Set<number>();
  if (post.coverMediaId) wanted.add(post.coverMediaId);
  for (const block of post.blocks ?? []) {
    if (block.blockType === 'IMAGE') wanted.add(block.mediaId);
  }
  if (wanted.size > 0) {
    const found = await tx.media.findMany({
      where: { id: { in: [...wanted] } },
      select: { id: true },
    });
    const existing = new Set(found.map((media) => media.id));
    if (post.coverMediaId && !existing.has(post.coverMediaId)) {
      issues.push({ path: ['coverMediaId'], message: 'That image no longer exists' });
    }
    post.blocks?.forEach((block, index) => {
      if (block.blockType === 'IMAGE' && !existing.has(block.mediaId)) {
        issues.push({ path: ['blocks', index, 'mediaId'], message: 'That image no longer exists' });
      }
    });
  }

  if (issues.length > 0) throw new ValidationError(issues);
}

/** Replaces every block of the post; positions follow the array order (0..n-1). */
async function writeBlocks(tx: Tx, postId: number, blocks: BlockInput[]): Promise<void> {
  await tx.postBlock.deleteMany({ where: { postId } });
  await tx.postBlock.createMany({
    data: blocks.map((block, position) => {
      // A formatted paragraph also keeps its plain text in `content` (search, old readers).
      const rich = block.blockType === 'P' ? block.rich : undefined;
      return {
        postId,
        position,
        blockType: block.blockType,
        content: rich ? richToPlainText(rich) : (block.content ?? null),
        ...(rich && { rich }),
        mediaId: block.blockType === 'IMAGE' ? block.mediaId : null,
      };
    }),
  });
}

async function findOwnedPost(tx: Tx, ownerId: number, id: number) {
  const post = await tx.post.findFirst({
    where: { id, ownerId },
    select: {
      id: true,
      postType: true,
      categoryId: true,
      location: true,
      isFeatured: true,
      coverMediaId: true,
      publishedAt: true,
    },
  });
  if (!post) throw postNotFound();
  return post;
}

// ─── Routes ─────────────────────────────────────────────

export async function listAdminPosts(
  ownerId: number,
  query: ListAdminPostsQuery,
): Promise<{ posts: AdminPostListItem[]; meta: PaginationMeta }> {
  const { status, type, categoryId, q, page, limit } = query;
  const where: Prisma.PostWhereInput = {
    ownerId,
    ...(status && { status }),
    ...(type && { postType: type }),
    ...(categoryId && { categoryId }),
    ...(q && { title: { contains: q, mode: 'insensitive' } }),
  };

  const [rows, total] = await Promise.all([
    prisma.post.findMany({
      where,
      select: adminPostListSelect,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.post.count({ where }),
  ]);

  return { posts: rows.map(toAdminPostListItem), meta: { page, limit, total } };
}

export async function getAdminPost(ownerId: number, id: number): Promise<AdminPostDetail> {
  const row = await prisma.post.findFirst({ where: { id, ownerId }, select: detailSelect });
  if (!row) throw postNotFound();
  return toDetail(row);
}

export async function createAdminPost(
  ownerId: number,
  input: CreatePostInput,
): Promise<AdminPostDetail> {
  const { blocks, ...fields } = input;
  let id: number;
  try {
    id = await prisma.$transaction(async (tx) => {
      await checkReferences(tx, { ...fields, blocks });
      // Always a draft first; publishing is a separate, explicit step.
      const post = await tx.post.create({
        data: { ...fields, ownerId, status: 'DRAFT', publishedAt: null },
        select: { id: true },
      });
      await writeBlocks(tx, post.id, blocks);
      return post.id;
    });
  } catch (error) {
    throw mapWriteError(error);
  }
  return getAdminPost(ownerId, id);
}

export async function updateAdminPost(
  ownerId: number,
  id: number,
  input: UpdatePostInput,
): Promise<AdminPostDetail> {
  const { blocks, status, ...fields } = input;
  try {
    await prisma.$transaction(async (tx) => {
      const current = await findOwnedPost(tx, ownerId, id);
      // The rules apply to the post as it will be, not just to the fields sent.
      const next = {
        postType: fields.postType ?? current.postType,
        categoryId: fields.categoryId ?? current.categoryId,
        location: fields.location !== undefined ? fields.location : current.location,
        isFeatured: fields.isFeatured ?? current.isFeatured,
        coverMediaId:
          fields.coverMediaId !== undefined ? fields.coverMediaId : current.coverMediaId,
        blocks,
      };
      await checkReferences(tx, next);

      // Publishing keeps an existing date or sets today; unpublishing clears it
      // ("null while DRAFT", docs/database.md#posts).
      const publishing =
        status === 'PUBLISHED'
          ? { status, publishedAt: current.publishedAt ?? today() }
          : status === 'DRAFT'
            ? { status, publishedAt: null }
            : {};

      await tx.post.update({ where: { id }, data: { ...fields, ...publishing } });
      if (blocks) await writeBlocks(tx, id, blocks);
    });
  } catch (error) {
    throw mapWriteError(error);
  }
  return getAdminPost(ownerId, id);
}

export async function replaceAdminPostBlocks(
  ownerId: number,
  id: number,
  blocks: BlockInput[],
): Promise<AdminPostBlock[]> {
  try {
    await prisma.$transaction(async (tx) => {
      const current = await findOwnedPost(tx, ownerId, id);
      await checkReferences(tx, {
        postType: current.postType,
        categoryId: current.categoryId,
        location: current.location,
        isFeatured: current.isFeatured,
        coverMediaId: current.coverMediaId,
        blocks,
      });
      await writeBlocks(tx, id, blocks);
      // Mark the post as edited.
      await tx.post.update({ where: { id }, data: { updatedAt: new Date() } });
    });
  } catch (error) {
    throw mapWriteError(error);
  }
  const rows = await prisma.postBlock.findMany({
    where: { postId: id },
    select: blockSelect,
    orderBy: { position: 'asc' },
  });
  return rows.map(toBlock);
}

export async function deleteAdminPost(ownerId: number, id: number): Promise<void> {
  // Blocks go with it (ON DELETE CASCADE); its images stay in the library.
  const result = await prisma.post.deleteMany({ where: { id, ownerId } });
  if (result.count === 0) throw postNotFound();
}
