// Admin profile routes (docs/api.md#profile, #profile-lists): /api/v1/admin/profile, and one router
// per profile list built from its config. Every route needs an admin session; state-changing ones
// also need the CSRF header.
import { Router } from 'express';

import {
  profileItemIdParamsSchema,
  reorderBodySchema,
  updateProfileBodySchema,
} from '@my-portfolio/shared';

import { getProfile, listHandlers, patchProfile } from '../../controllers/admin-profile.js';
import { requireCsrf } from '../../middleware/csrf.js';
import { requireAdmin } from '../../middleware/require-admin.js';
import { validate } from '../../middleware/validate.js';
import type { AnyProfileListConfig } from '../../services/profile-lists/config.js';

export const adminProfileRouter: Router = Router();

adminProfileRouter.use(requireAdmin);

adminProfileRouter.get('/', getProfile);

adminProfileRouter.patch(
  '/',
  requireCsrf,
  validate({ body: updateProfileBodySchema }),
  patchProfile,
);

/** GET, POST, PATCH /:id, DELETE /:id and, for hand-ordered lists, PUT /order. */
export function profileListRouter(config: AnyProfileListConfig): Router {
  const router = Router();
  const handlers = listHandlers(config);

  router.use(requireAdmin);

  router.get('/', handlers.getAll);

  router.post('/', requireCsrf, validate({ body: config.createSchema }), handlers.create);

  // Before /:id so "order" is never read as an id. Automatically sorted lists (experiences)
  // have no /order, so it falls through to 404.
  if (config.orderField) {
    router.put('/order', requireCsrf, validate({ body: reorderBodySchema }), handlers.reorder);
  }

  router.patch(
    '/:id',
    requireCsrf,
    validate({ params: profileItemIdParamsSchema, body: config.updateSchema }),
    handlers.update,
  );

  router.delete(
    '/:id',
    requireCsrf,
    validate({ params: profileItemIdParamsSchema }),
    handlers.remove,
  );

  return router;
}
