// The /api/v1/admin router. Every admin response is marked noindex (docs/auth.md#hardening).
// Admin resources added later mount here behind requireAdmin + requireCsrf.
import { Router } from 'express';

import { authRouter } from './auth.js';
import { adminCategoriesRouter } from './categories.js';
import { mediaRouter } from './media.js';
import { adminPostsRouter } from './posts.js';
import { adminProfileRouter, profileListRouter } from './profile.js';
import { adminStatsRouter } from './stats.js';
import { adminSubscribersRouter } from './subscribers.js';
import { PROFILE_LISTS } from '../../services/profile-lists/lists.js';

export const adminRouter: Router = Router();

adminRouter.use((_req, res, next) => {
  res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
});

adminRouter.use('/auth', authRouter);
adminRouter.use('/media', mediaRouter);
adminRouter.use('/categories', adminCategoriesRouter);
adminRouter.use('/posts', adminPostsRouter);
adminRouter.use('/profile', adminProfileRouter);
adminRouter.use('/subscribers', adminSubscribersRouter);
adminRouter.use('/stats', adminStatsRouter);
// social-links, facts, story-paragraphs, skills, projects, experiences, services.
for (const list of PROFILE_LISTS) {
  adminRouter.use(`/${list.name}`, profileListRouter(list));
}
