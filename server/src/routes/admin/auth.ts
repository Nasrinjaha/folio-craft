// Admin auth routes, mounted at /api/v1/admin/auth (docs/auth.md, docs/api.md#auth-routes).
// Rate limiters run first, so invalid requests count toward the limit too.
import { Router } from 'express';

import { changePasswordBodySchema, loginBodySchema } from '@my-portfolio/shared';

import { getMe, postLogin, postLogout, postRefresh, putPassword } from '../../controllers/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import {
  loginRateLimit,
  passwordRateLimit,
  refreshRateLimit,
} from '../../middleware/rate-limit.js';
import { requireAdmin } from '../../middleware/require-admin.js';
import { validate } from '../../middleware/validate.js';

export const authRouter: Router = Router();

// No CSRF on login: there is no CSRF cookie yet, and SameSite=Strict + a JSON body cover it.
authRouter.post(
  '/login',
  loginRateLimit.middleware,
  validate({ body: loginBodySchema }),
  postLogin,
);

// No requireAdmin: the access token is usually the expired one being replaced.
authRouter.post('/refresh', refreshRateLimit.middleware, requireCsrf, postRefresh);

authRouter.post('/logout', requireAdmin, requireCsrf, postLogout);

authRouter.get('/me', requireAdmin, getMe);

authRouter.put(
  '/password',
  passwordRateLimit.middleware,
  requireAdmin,
  requireCsrf,
  validate({ body: changePasswordBodySchema }),
  putPassword,
);
