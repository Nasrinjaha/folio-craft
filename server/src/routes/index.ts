// The /api/v1 router: mounts each resource's routes.
import { Router } from 'express';

import { profileRouter } from './profile.js';

export const apiRouter: Router = Router();

apiRouter.use('/profile', profileRouter);
