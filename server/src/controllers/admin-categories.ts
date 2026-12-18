// Admin category routes. `validate` has already replaced req.query / req.params / req.body with
// parsed values.
import type { Request, Response } from 'express';

import type {
  AdminCategory,
  ApiSuccess,
  CategoryIdParams,
  CreateCategoryInput,
  ListCategoriesQuery,
  UpdateCategoryInput,
} from '@my-portfolio/shared';

import {
  createCategory,
  deleteCategory as removeCategory,
  listAdminCategories,
  renameCategory,
} from '../services/admin-categories.js';

// GET /api/v1/admin/categories?section=
export async function getCategories(
  req: Request,
  res: Response<ApiSuccess<AdminCategory[]>>,
): Promise<void> {
  res.json({
    success: true,
    data: await listAdminCategories(req.query as ListCategoriesQuery),
  });
}

// POST /api/v1/admin/categories
export async function postCategory(
  req: Request,
  res: Response<ApiSuccess<AdminCategory>>,
): Promise<void> {
  const category = await createCategory(req.body as CreateCategoryInput);
  res.status(201).json({ success: true, data: category });
}

// PATCH /api/v1/admin/categories/:id
export async function patchCategory(
  req: Request,
  res: Response<ApiSuccess<AdminCategory>>,
): Promise<void> {
  const { id } = req.params as unknown as CategoryIdParams;
  const { name } = req.body as UpdateCategoryInput;
  res.json({ success: true, data: await renameCategory(id, name) });
}

// DELETE /api/v1/admin/categories/:id
export async function deleteCategory(
  req: Request,
  res: Response<ApiSuccess<{ deleted: true }>>,
): Promise<void> {
  const { id } = req.params as unknown as CategoryIdParams;
  await removeCategory(id);
  res.json({ success: true, data: { deleted: true } });
}
