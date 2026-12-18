// The /api/v1/admin router. Every admin response is marked noindex (docs/auth.md#hardening).
// Admin resources added later mount here behind requireAdmin + requireCsrf.
import { Router } from 'express';

import { authRouter } from './auth.js';

export const adminRouter: Router = Router();

adminRouter.use((_req, res, next) => {
  res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
});

adminRouter.use('/auth', authRouter);
