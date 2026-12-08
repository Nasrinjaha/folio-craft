// Public profile routes, mounted at /api/v1/profile. Read-only, no input to validate.
import { Router } from 'express';

import { getProfile } from '../controllers/profile.js';

export const profileRouter: Router = Router();

profileRouter.get('/', getProfile);
