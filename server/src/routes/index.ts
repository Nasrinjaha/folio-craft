// The /api/v1 router: mounts each resource's routes.
import { Router } from 'express';

import { categoriesRouter } from './categories.js';
import { postsRouter } from './posts.js';
import { profileRouter } from './profile.js';

export const apiRouter: Router = Router();

apiRouter.use('/profile', profileRouter);
apiRouter.use('/posts', postsRouter);
apiRouter.use('/categories', categoriesRouter);
