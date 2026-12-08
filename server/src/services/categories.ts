// Categories for the filter pills, each with its number of PUBLISHED posts.
import type { CategoryWithCount, ListCategoriesQuery } from '@my-portfolio/shared';

import { prisma } from '../lib/prisma.js';

export async function listCategories(query: ListCategoriesQuery): Promise<CategoryWithCount[]> {
  const rows = await prisma.category.findMany({
    where: query.section ? { section: query.section } : {},
    select: {
      id: true,
      name: true,
      section: true,
      // Drafts are never counted.
      _count: { select: { posts: { where: { status: 'PUBLISHED' } } } },
    },
    orderBy: [{ section: 'asc' }, { name: 'asc' }],
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    section: row.section,
    postCount: row._count.posts,
  }));
}
