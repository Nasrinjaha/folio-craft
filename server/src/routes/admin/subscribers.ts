// Admin subscriber routes, mounted at /api/v1/admin/subscribers (docs/api.md#subscribers).
// Every route needs an admin session; the PATCH also needs the CSRF header. There is no DELETE:
// subscribers are deactivated, never removed.
import { Router } from 'express';

import {
  exportSubscribersQuerySchema,
  listSubscribersQuerySchema,
  subscriberIdParamsSchema,
  updateSubscriberBodySchema,
} from '@my-portfolio/shared';

import {
  exportSubscribersCsv,
  getSubscribers,
  patchSubscriber,
} from '../../controllers/admin-subscribers.js';
import { requireCsrf } from '../../middleware/csrf.js';
import { requireAdmin } from '../../middleware/require-admin.js';
import { validate } from '../../middleware/validate.js';

export const adminSubscribersRouter: Router = Router();

adminSubscribersRouter.use(requireAdmin);

adminSubscribersRouter.get('/', validate({ query: listSubscribersQuerySchema }), getSubscribers);

// Before /:id, so "export" is never read as an id.
adminSubscribersRouter.get(
  '/export',
  validate({ query: exportSubscribersQuerySchema }),
  exportSubscribersCsv,
);

adminSubscribersRouter.patch(
  '/:id',
  requireCsrf,
  validate({ params: subscriberIdParamsSchema, body: updateSubscriberBodySchema }),
  patchSubscriber,
);
