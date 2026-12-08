// POST /api/v1/subscribers. `validate` has already parsed req.body.
import type { Request, Response } from 'express';

import type { ApiSuccess, SubscribeInput, SubscribeResult } from '@my-portfolio/shared';

import { subscribe } from '../services/subscribers.js';

export async function createSubscriber(
  req: Request,
  res: Response<ApiSuccess<SubscribeResult>>,
): Promise<void> {
  await subscribe(req.body as SubscribeInput);
  // Same response for a new and an existing email.
  res.status(200).json({ success: true, data: { subscribed: true } });
}
