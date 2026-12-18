// Admin category management (docs/api.md#categories). Unlike the public list, counts include drafts.
// The section never changes: it is part of the composite foreign key from post.
import type {
  AdminCategory,
  CreateCategoryInput,
  ListCategoriesQuery,
  PostType,
} from '@my-portfolio/shared';

import { Prisma } from '../generated/prisma/client.js';
import { AppError } from '../lib/app-error.js';
import { prisma } from '../lib/prisma.js';

const adminCategorySelect = {
  id: true,
  name: true,
  section: true,
  _count: { select: { posts: true } },
} satisfies Prisma.CategorySelect;

type AdminCategoryRow = Prisma.CategoryGetPayload<{ select: typeof adminCategorySelect }>;

function toAdminCategory(row: AdminCategoryRow): AdminCategory {
  return { id: row.id, name: row.name, section: row.section, postCount: row._count.posts };
}

const SECTION_LABEL: Record<PostType, string> = { BLOG: 'Blog', JOURNAL: 'Journal' };

function knownError(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

function categoryNotFound(): AppError {
  return new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found');
}

/** P2002 from either unique index: (name, section) or (lower(name), section). */
function categoryExists(section: PostType): AppError {
  const message = `A ${SECTION_LABEL[section]} category with that name already exists`;
  return new AppError(409, 'CATEGORY_EXISTS', message, [{ path: ['name'], message }]);
}

function categoryInUse(postCount: number | null): AppError {
  const posts = postCount === null ? 'posts' : `${postCount} ${postCount === 1 ? 'post' : 'posts'}`;
  return new AppError(
    409,
    'CATEGORY_IN_USE',
    `This category still has ${posts}. Move them to another category or delete them first.`,
  );
}

export async function listAdminCategories(query: ListCategoriesQuery): Promise<AdminCategory[]> {
  const rows = await prisma.category.findMany({
    where: query.section ? { section: query.section } : {},
    select: adminCategorySelect,
    orderBy: [{ section: 'asc' }, { name: 'asc' }],
  });
  return rows.map(toAdminCategory);
}

export async function createCategory({
  name,
  section,
}: CreateCategoryInput): Promise<AdminCategory> {
  try {
    const row = await prisma.category.create({
      data: { name, section },
      select: adminCategorySelect,
    });
    return toAdminCategory(row);
  } catch (error) {
    if (knownError(error, 'P2002')) throw categoryExists(section);
    throw error;
  }
}

export async function renameCategory(id: number, name: string): Promise<AdminCategory> {
  const current = await prisma.category.findUnique({ where: { id }, select: { section: true } });
  if (!current) throw categoryNotFound();

  try {
    const row = await prisma.category.update({
      where: { id },
      data: { name },
      select: adminCategorySelect,
    });
    return toAdminCategory(row);
  } catch (error) {
    if (knownError(error, 'P2002')) throw categoryExists(current.section);
    // Deleted between the lookup and the update.
    if (knownError(error, 'P2025')) throw categoryNotFound();
    throw error;
  }
}

export async function deleteCategory(id: number): Promise<void> {
  try {
    await prisma.$transaction(async (tx) => {
      const category = await tx.category.findUnique({
        where: { id },
        select: { _count: { select: { posts: true } } },
      });
      if (!category) throw categoryNotFound();
      if (category._count.posts > 0) throw categoryInUse(category._count.posts);
      await tx.category.delete({ where: { id } });
    });
  } catch (error) {
    // A post added between the count and the delete: the RESTRICT rule stops it.
    if (knownError(error, 'P2003')) throw categoryInUse(null);
    throw error;
  }
}
