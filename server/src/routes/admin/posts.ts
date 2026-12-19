// Admin post routes, mounted at /api/v1/admin/posts (docs/api.md#posts).
// Every route needs an admin session; state-changing ones also need the CSRF header.
import { Router } from 'express';

import {
  createPostBodySchema,
  listAdminPostsQuerySchema,
  postIdParamsSchema,
  replaceBlocksBodySchema,
  updatePostBodySchema,
} from '@my-portfolio/shared';

import {
  deletePost,
  getPost,
  getPosts,
  patchPost,
  postPost,
  putBlocks,
} from '../../controllers/admin-posts.js';
import { requireCsrf } from '../../middleware/csrf.js';
import { requireAdmin } from '../../middleware/require-admin.js';
import { validate } from '../../middleware/validate.js';

export const adminPostsRouter: Router = Router();

adminPostsRouter.use(requireAdmin);

// Drafts included; filters status, type, categoryId and q (title search).
adminPostsRouter.get('/', validate({ query: listAdminPostsQuerySchema }), getPosts);

adminPostsRouter.get('/:id', validate({ params: postIdParamsSchema }), getPost);

// Creates a DRAFT together with its first blocks, in one transaction.
adminPostsRouter.post('/', requireCsrf, validate({ body: createPostBodySchema }), postPost);

// Fields, status (publish / unpublish) and optionally the full block list, in one transaction.
adminPostsRouter.patch(
  '/:id',
  requireCsrf,
  validate({ params: postIdParamsSchema, body: updatePostBodySchema }),
  patchPost,
);

// Replaces every block; positions follow the array order.
adminPostsRouter.put(
  '/:id/blocks',
  requireCsrf,
  validate({ params: postIdParamsSchema, body: replaceBlocksBodySchema }),
  putBlocks,
);

// Blocks go with the post (ON DELETE CASCADE).
adminPostsRouter.delete('/:id', requireCsrf, validate({ params: postIdParamsSchema }), deletePost);
