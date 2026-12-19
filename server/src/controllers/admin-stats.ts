// Admin dashboard stats. requireAdmin has set req.owner.
import type { Request, Response } from 'express';

import type { AdminStats, ApiSuccess } from '@my-portfolio/shared';

import { AppError } from '../lib/app-error.js';
import { getAdminStats } from '../services/admin-stats.js';

// GET /api/v1/admin/stats
export async function getStats(req: Request, res: Response<ApiSuccess<AdminStats>>): Promise<void> {
  if (!req.owner) throw new AppError(401, 'UNAUTHORIZED', 'Please log in');
  res.json({ success: true, data: await getAdminStats(req.owner.id) });
}
