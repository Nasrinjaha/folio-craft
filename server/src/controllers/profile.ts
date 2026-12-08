// GET /api/v1/profile
import type { Request, Response } from 'express';

import type { ApiSuccess, PublicProfile } from '@my-portfolio/shared';

import { getPublicProfile } from '../services/profile.js';

export async function getProfile(
  _req: Request,
  res: Response<ApiSuccess<PublicProfile>>,
): Promise<void> {
  const profile = await getPublicProfile();
  res.json({ success: true, data: profile });
}
