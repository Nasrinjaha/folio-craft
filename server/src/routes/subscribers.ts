// Newsletter sign-up, mounted at /api/v1/subscribers.
import { Router } from 'express';

import { subscribeBodySchema } from '@my-portfolio/shared';

import { createSubscriber } from '../controllers/subscribers.js';
import { subscribeRateLimit } from '../middleware/rate-limit.js';
import { validate } from '../middleware/validate.js';

export const subscribersRouter: Router = Router();

// The limiter runs first, so invalid requests count toward the limit too.
subscribersRouter.post(
  '/',
  subscribeRateLimit.middleware,
  validate({ body: subscribeBodySchema }),
  createSubscriber,
);
