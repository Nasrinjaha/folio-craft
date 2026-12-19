// GET /api/v1/admin/stats: the dashboard's numbers (docs/api.md#stats).
import type { AdminPostListItem } from './admin-posts.js';

export interface AdminStats {
  publishedBlogPosts: number;
  publishedJournalPosts: number;
  /** Drafts of both types. */
  drafts: number;
  activeSubscribers: number;
  /** Sign-ups in the last 30 days, whether or not they are still active. */
  newSubscribersLast30Days: number;
  /** The 5 most recently edited posts, any status. */
  recentPosts: AdminPostListItem[];
}
