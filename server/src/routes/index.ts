// The /api/v1 router: mounts each resource's routes.
import { Router } from 'express';

import { adminRouter } from './admin/index.js';
import { categoriesRouter } from './categories.js';
import { postsRouter } from './posts.js';
import { profileRouter } from './profile.js';
import { subscribersRouter } from './subscribers.js';

export const apiRouter: Router = Router();

apiRouter.use('/profile', profileRouter);
apiRouter.use('/posts', postsRouter);
apiRouter.use('/categories', categoriesRouter);
apiRouter.use('/subscribers', subscribersRouter);
apiRouter.use('/admin', adminRouter);
