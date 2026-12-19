// Newsletter subscribers for the admin (docs/api.md#subscribers). Every query is scoped to the
// logged-in owner. Rows are never deleted: deactivating sets isActive to false.
import type {
  AdminSubscriber,
  ListSubscribersQuery,
  SubscriberFilters,
  SubscribersMeta,
} from '@my-portfolio/shared';

import type { Prisma } from '../generated/prisma/client.js';
import { AppError } from '../lib/app-error.js';
import { prisma } from '../lib/prisma.js';

// No ownerId or timestamps beyond the sign-up date.
const subscriberSelect = {
  id: true,
  email: true,
  source: true,
  subscribedAt: true,
  isActive: true,
} satisfies Prisma.SubscriberSelect;

type SubscriberRow = Prisma.SubscriberGetPayload<{ select: typeof subscriberSelect }>;

// Newest first; the id breaks ties between sign-ups in the same instant.
const newestFirst = [
  { subscribedAt: 'desc' },
  { id: 'desc' },
] satisfies Prisma.SubscriberOrderByWithRelationInput[];

function toAdminSubscriber(row: SubscriberRow): AdminSubscriber {
  return { ...row, subscribedAt: row.subscribedAt.toISOString() };
}

/** The filters shared by the list and the export. Emails are citext; the search ignores case. */
function buildWhere(ownerId: number, filters: SubscriberFilters): Prisma.SubscriberWhereInput {
  return {
    ownerId,
    ...(filters.q && { email: { contains: filters.q, mode: 'insensitive' } }),
    ...(filters.active !== undefined && { isActive: filters.active }),
    ...(filters.source && { source: filters.source }),
  };
}

export async function listSubscribers(
  ownerId: number,
  query: ListSubscribersQuery,
): Promise<{ items: AdminSubscriber[]; meta: SubscribersMeta }> {
  const { page, limit } = query;
  const where = buildWhere(ownerId, query);
  const [rows, total, all, active] = await Promise.all([
    prisma.subscriber.findMany({
      where,
      select: subscriberSelect,
      orderBy: newestFirst,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.subscriber.count({ where }),
    prisma.subscriber.count({ where: { ownerId } }),
    prisma.subscriber.count({ where: { ownerId, isActive: true } }),
  ]);
  return {
    items: rows.map(toAdminSubscriber),
    meta: { page, limit, total, counts: { all, active } },
  };
}

export async function setSubscriberActive(
  ownerId: number,
  id: number,
  isActive: boolean,
): Promise<AdminSubscriber> {
  // updateMany so the owner filter is part of the write: another owner's id updates nothing.
  const { count } = await prisma.subscriber.updateMany({
    where: { id, ownerId },
    data: { isActive },
  });
  if (count === 0) throw new AppError(404, 'SUBSCRIBER_NOT_FOUND', 'Subscriber not found');
  const row = await prisma.subscriber.findUniqueOrThrow({
    where: { id },
    select: subscriberSelect,
  });
  return toAdminSubscriber(row);
}

/** Every subscriber matching the filters, in list order, for the CSV export. */
export async function exportSubscribers(
  ownerId: number,
  filters: SubscriberFilters,
): Promise<AdminSubscriber[]> {
  const rows = await prisma.subscriber.findMany({
    where: buildWhere(ownerId, filters),
    select: subscriberSelect,
    orderBy: newestFirst,
  });
  return rows.map(toAdminSubscriber);
}
