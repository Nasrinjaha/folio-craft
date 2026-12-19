// Admin subscriber handlers. `validate` has already parsed params, query and body, and
// requireAdmin has set req.owner.
import type { Request, Response } from 'express';

import type {
  AdminSubscriber,
  ApiSuccess,
  ListSubscribersQuery,
  SubscriberFilters,
  SubscriberIdParams,
  SubscribersMeta,
  UpdateSubscriberInput,
} from '@my-portfolio/shared';

import { AppError } from '../lib/app-error.js';
import { toCsv } from '../lib/csv.js';
import {
  exportSubscribers,
  listSubscribers,
  setSubscriberActive,
} from '../services/admin-subscribers.js';

const CSV_HEADER = ['email', 'source', 'subscribedAt', 'isActive'] as const;

function ownerId(req: Request): number {
  if (!req.owner) throw new AppError(401, 'UNAUTHORIZED', 'Please log in');
  return req.owner.id;
}

// GET /api/v1/admin/subscribers?q=&active=&source=&page=&limit=
export async function getSubscribers(
  req: Request,
  res: Response<ApiSuccess<AdminSubscriber[], SubscribersMeta>>,
): Promise<void> {
  const { items, meta } = await listSubscribers(
    ownerId(req),
    req.query as unknown as ListSubscribersQuery,
  );
  res.json({ success: true, data: items, meta });
}

// PATCH /api/v1/admin/subscribers/:id
export async function patchSubscriber(
  req: Request,
  res: Response<ApiSuccess<AdminSubscriber>>,
): Promise<void> {
  const { id } = req.params as unknown as SubscriberIdParams;
  const { isActive } = req.body as UpdateSubscriberInput;
  res.json({ success: true, data: await setSubscriberActive(ownerId(req), id, isActive) });
}

// GET /api/v1/admin/subscribers/export?q=&active=&source=
// The API's one non-JSON response (docs/api.md#response-shape).
export async function exportSubscribersCsv(req: Request, res: Response): Promise<void> {
  const subscribers = await exportSubscribers(
    ownerId(req),
    req.query as unknown as SubscriberFilters,
  );
  const csv = toCsv(
    CSV_HEADER,
    subscribers.map((row) => [row.email, row.source, row.subscribedAt, row.isActive]),
  );
  const today = new Date().toISOString().slice(0, 10);
  res.set('Cache-Control', 'no-store');
  // Sets Content-Disposition: attachment; filename="subscribers-YYYY-MM-DD.csv".
  res.attachment(`subscribers-${today}.csv`);
  res.type('text/csv; charset=utf-8');
  res.send(csv);
}
