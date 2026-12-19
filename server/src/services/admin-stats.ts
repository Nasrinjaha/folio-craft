// The admin dashboard's numbers (docs/api.md#stats). Every query is scoped to the owner, and they
// are independent, so they run in parallel.
import type { AdminStats } from '@my-portfolio/shared';

import { prisma } from '../lib/prisma.js';
import { adminPostListSelect, toAdminPostListItem } from './admin-posts.js';

const RECENT_POSTS = 5;
const NEW_SUBSCRIBER_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export async function getAdminStats(ownerId: number): Promise<AdminStats> {
  const since = new Date(Date.now() - NEW_SUBSCRIBER_DAYS * DAY_MS);
  const [
    publishedBlogPosts,
    publishedJournalPosts,
    drafts,
    activeSubscribers,
    newSubscribersLast30Days,
    recent,
  ] = await Promise.all([
    prisma.post.count({ where: { ownerId, status: 'PUBLISHED', postType: 'BLOG' } }),
    prisma.post.count({ where: { ownerId, status: 'PUBLISHED', postType: 'JOURNAL' } }),
    prisma.post.count({ where: { ownerId, status: 'DRAFT' } }),
    prisma.subscriber.count({ where: { ownerId, isActive: true } }),
    // Sign-ups, so a subscriber who left since still counts as new that month.
    prisma.subscriber.count({ where: { ownerId, subscribedAt: { gte: since } } }),
    // Most recently edited first, so the draft being written leads.
    prisma.post.findMany({
      where: { ownerId },
      select: adminPostListSelect,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      take: RECENT_POSTS,
    }),
  ]);
  return {
    publishedBlogPosts,
    publishedJournalPosts,
    drafts,
    activeSubscribers,
    newSubscribersLast30Days,
    recentPosts: recent.map(toAdminPostListItem),
  };
}
