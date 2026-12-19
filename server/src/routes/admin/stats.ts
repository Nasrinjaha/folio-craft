// Admin dashboard stats, mounted at /api/v1/admin/stats (docs/api.md#stats). Read-only: an admin
// session is needed, no CSRF header.
import { Router } from 'express';

import { getStats } from '../../controllers/admin-stats.js';
import { requireAdmin } from '../../middleware/require-admin.js';

export const adminStatsRouter: Router = Router();

adminStatsRouter.use(requireAdmin);

adminStatsRouter.get('/', getStats);
