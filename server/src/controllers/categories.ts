// GET /api/v1/categories. `validate` has already parsed req.query.
import type { Request, Response } from 'express';

import type { ApiSuccess, CategoryWithCount, ListCategoriesQuery } from '@my-portfolio/shared';

import { listCategories as listCategoriesWithCounts } from '../services/categories.js';

export async function listCategories(
  req: Request,
  res: Response<ApiSuccess<CategoryWithCount[]>>,
): Promise<void> {
  const categories = await listCategoriesWithCounts(req.query as ListCategoriesQuery);
  res.json({ success: true, data: categories });
}
