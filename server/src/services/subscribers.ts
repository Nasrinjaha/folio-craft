// Newsletter sign-up: the only public write (see docs/database.md#public-access).
import type { SubscribeInput } from '@my-portfolio/shared';

import { prisma } from '../lib/prisma.js';

async function getSiteOwnerId(): Promise<number> {
  // Same rule as the profile: the single site owner is the oldest row.
  const owner = await prisma.siteOwner.findFirst({ orderBy: { id: 'asc' }, select: { id: true } });
  if (!owner) {
    // A setup problem, not the reader's: a 500, with the reason in the server log.
    throw new Error('Cannot store a subscriber: no site owner exists');
  }
  return owner.id;
}

/**
 * Creates the subscriber, or reactivates them if the email is already on the list.
 * `email` is citext, so any capitalisation matches the same row. Returns nothing, so the
 * caller can't tell a new sign-up from an existing one.
 */
export async function subscribe({ email, source }: SubscribeInput): Promise<void> {
  const ownerId = await getSiteOwnerId();

  await prisma.subscriber.upsert({
    where: { email },
    create: { ownerId, email, source },
    update: { isActive: true },
    select: { id: true },
  });
}
