// Public post routes, mounted at /api/v1/posts. Read-only; published posts only.
import { Router } from 'express';

import { listPostsQuerySchema, postSlugParamsSchema } from '@my-portfolio/shared';

import { getPost, getRelated, listPosts } from '../controllers/posts.js';
import { validate } from '../middleware/validate.js';

export const postsRouter: Router = Router();

postsRouter.get('/', validate({ query: listPostsQuerySchema }), listPosts);
postsRouter.get('/:slug', validate({ params: postSlugParamsSchema }), getPost);
postsRouter.get('/:slug/related', validate({ params: postSlugParamsSchema }), getRelated);
