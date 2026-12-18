// Admin media routes, mounted at /api/v1/admin/media (docs/api.md#media).
// Every route needs an admin session; state-changing ones also need the CSRF header.
import { Router } from 'express';

import {
  createMediaBodySchema,
  listMediaQuerySchema,
  mediaIdParamsSchema,
  updateMediaBodySchema,
} from '@my-portfolio/shared';

import {
  deleteMedia,
  getMediaList,
  patchMedia,
  postMedia,
  postSign,
} from '../../controllers/media.js';
import { requireCsrf } from '../../middleware/csrf.js';
import { requireAdmin } from '../../middleware/require-admin.js';
import { validate } from '../../middleware/validate.js';

export const mediaRouter: Router = Router();

mediaRouter.use(requireAdmin);

mediaRouter.post('/sign', requireCsrf, postSign);

mediaRouter.get('/', validate({ query: listMediaQuerySchema }), getMediaList);

mediaRouter.post('/', requireCsrf, validate({ body: createMediaBodySchema }), postMedia);

mediaRouter.patch(
  '/:id',
  requireCsrf,
  validate({ params: mediaIdParamsSchema, body: updateMediaBodySchema }),
  patchMedia,
);

mediaRouter.delete('/:id', requireCsrf, validate({ params: mediaIdParamsSchema }), deleteMedia);
