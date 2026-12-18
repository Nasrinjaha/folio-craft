// Admin category routes, mounted at /api/v1/admin/categories (docs/api.md#categories).
// Every route needs an admin session; state-changing ones also need the CSRF header.
import { Router } from 'express';

import {
  categoryIdParamsSchema,
  createCategoryBodySchema,
  listCategoriesQuerySchema,
  updateCategoryBodySchema,
} from '@my-portfolio/shared';

import {
  deleteCategory,
  getCategories,
  patchCategory,
  postCategory,
} from '../../controllers/admin-categories.js';
import { requireCsrf } from '../../middleware/csrf.js';
import { requireAdmin } from '../../middleware/require-admin.js';
import { validate } from '../../middleware/validate.js';

export const adminCategoriesRouter: Router = Router();

adminCategoriesRouter.use(requireAdmin);

adminCategoriesRouter.get('/', validate({ query: listCategoriesQuerySchema }), getCategories);

adminCategoriesRouter.post(
  '/',
  requireCsrf,
  validate({ body: createCategoryBodySchema }),
  postCategory,
);

// Rename only: a `section` in the body is rejected with 400.
adminCategoriesRouter.patch(
  '/:id',
  requireCsrf,
  validate({ params: categoryIdParamsSchema, body: updateCategoryBodySchema }),
  patchCategory,
);

adminCategoriesRouter.delete(
  '/:id',
  requireCsrf,
  validate({ params: categoryIdParamsSchema }),
  deleteCategory,
);
