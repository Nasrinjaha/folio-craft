// Public category routes, mounted at /api/v1/categories.
import { Router } from 'express';

import { listCategoriesQuerySchema } from '@my-portfolio/shared';

import { listCategories } from '../controllers/categories.js';
import { validate } from '../middleware/validate.js';

export const categoriesRouter: Router = Router();

categoriesRouter.get('/', validate({ query: listCategoriesQuerySchema }), listCategories);
