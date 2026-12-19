// <admin> (docs/admin.md#dashboard): quick actions, stat cards and recently edited posts, all from
// one GET /admin/stats.
import {
  ArrowRight,
  BookOpen,
  FilePen,
  ImagePlus,
  Mail,
  NotebookPen,
  PenLine,
  Plane,
  UserPlus,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useResolvedPath } from 'react-router';

import type { AdminPostListItem } from '@my-portfolio/shared';

import { BentoCard } from '@/components/content/bento-card';
import type { BentoTone } from '@/components/content/bento-card';
import { ErrorState } from '@/components/content/error-state';
import { Badge } from '@/components/core/badge';
import { Button } from '@/components/core/button';
import { Skeleton } from '@/components/ui/skeleton';
import { focusRing } from '@/lib/focus';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

import { useAdminStats } from '../hooks/use-admin-stats';
import { SECTION_LABEL } from '../hooks/use-categories';

const numberFormat = new Intl.NumberFormat('en');
const statGrid = 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-4';

/** Button only routes in-app for absolute paths, so relative ones are resolved first. */
function useHref(to: string): string {
  const { pathname, search } = useResolvedPath(to);
  return `${pathname}${search}`;
}

export function DashboardPage() {
  const stats = useAdminStats();
  const newBlogHref = useHref('posts/new');
  const newJournalHref = useHref('posts/new?type=journal');
  const mediaHref = useHref('media');

  let body: ReactNode;
  if (stats.isPending) {
    body = (
      <div role="status" aria-label="Loading the dashboard" className="flex flex-col gap-4">
        <div className={statGrid}>
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-[136px] rounded-xl bg-ink-100" />
          ))}
        </div>
        <Skeleton className="h-[320px] rounded-xl bg-ink-100" />
      </div>
    );
  } else if (stats.isError) {
    body = (
      <ErrorState
        title="Couldn't load your stats"
        message="Check your connection and try again. The quick actions above still work."
        onRetry={() => void stats.refetch()}
      />
    );
  } else {
    const data = stats.data;
    body = (
      <div className="flex flex-col gap-4">
        <div className={statGrid}>
          <StatCard
            tone="blue"
            icon={BookOpen}
            value={data.publishedBlogPosts}
            label="Published blog posts"
          />
          <StatCard
            tone="sky"
            icon={Plane}
            value={data.publishedJournalPosts}
            label="Published journal entries"
          />
          <StatCard
            tone="steel"
            icon={FilePen}
            value={data.drafts}
            label={data.drafts === 1 ? 'Draft' : 'Drafts'}
            to="posts?status=draft"
            linkLabel="See drafts"
          />
          <StatCard
            tone="white"
            icon={Mail}
            value={data.activeSubscribers}
            label="Active subscribers"
            to="subscribers?active=true"
            linkLabel="See subscribers"
          />
          <StatCard
            tone="wash"
            icon={UserPlus}
            value={data.newSubscribersLast30Days}
            label="New subscribers, last 30 days"
          />
        </div>
        <RecentPosts posts={data.recentPosts} newPostHref={newBlogHref} />
      </div>
    );
  }

  return (
    <div className="flex max-w-[1200px] flex-col gap-6">
      <title>Dashboard · Admin</title>
      <div className="flex flex-col gap-1">
        <h1 className="text-h3 font-bold tracking-snug text-ink-900">Dashboard</h1>
        <p className="text-sm text-ink-500">Your writing and newsletter at a glance.</p>
      </div>

      {/* Always available, even while stats load or fail. */}
      <nav aria-label="Quick actions" className="flex flex-wrap gap-2">
        <Button size="sm" iconLeft={PenLine} href={newBlogHref}>
          New blog post
        </Button>
        <Button size="sm" variant="secondary" iconLeft={NotebookPen} href={newJournalHref}>
          New journal entry
        </Button>
        <Button size="sm" variant="secondary" iconLeft={ImagePlus} href={mediaHref}>
          Upload image
        </Button>
      </nav>

      <section aria-label="Stats">{body}</section>
    </div>
  );
}

interface StatCardProps {
  tone: BentoTone;
  icon: LucideIcon;
  value: number;
  label: string;
  /** A relative admin path to the list behind the number. */
  to?: string;
  linkLabel?: string;
}

function StatCard({ tone, icon, value, label, to, linkLabel }: StatCardProps) {
  return (
    <BentoCard tone={tone} icon={icon} padding={24} interactive={Boolean(to)}>
      <div className="flex flex-col gap-1">
        <span className="text-[34px] leading-none font-bold tracking-snug text-ink-900">
          {numberFormat.format(value)}
        </span>
        <span className="text-sm font-semibold text-ink-700">{label}</span>
        {to ? (
          <Link
            to={to}
            className={cn(
              'text-primary-600 mt-2 inline-flex w-fit items-center gap-1 rounded text-[13px] font-semibold hover:underline',
              focusRing,
            )}
          >
            {linkLabel}
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        ) : null}
      </div>
    </BentoCard>
  );
}

function RecentPosts({ posts, newPostHref }: { posts: AdminPostListItem[]; newPostHref: string }) {
  return (
    <BentoCard
      title="Recently edited"
      tone="white"
      padding={24}
      action={
        <Link
          to="posts"
          className={cn(
            'text-primary-600 inline-flex items-center gap-1 rounded text-sm font-semibold hover:underline',
            focusRing,
          )}
        >
          All posts
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      }
    >
      {posts.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-ink-500">
            No posts yet. Your drafts and published posts show up here.
          </p>
          <Button size="sm" iconLeft={PenLine} href={newPostHref}>
            Write your first post
          </Button>
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-subtle">
          {posts.map((post) => (
            <li
              key={post.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 first:pt-0 last:pb-0"
            >
              <Link
                to={`posts/${post.id}`}
                className={cn(
                  'hover:text-primary-600 min-w-0 flex-1 truncate rounded text-[15px] font-semibold text-ink-900 hover:underline',
                  focusRing,
                )}
              >
                {post.title}
              </Link>
              <span className="text-[13px] text-ink-500">{SECTION_LABEL[post.postType]}</span>
              <Badge tone={post.status === 'PUBLISHED' ? 'blue' : 'outline'} size="sm">
                {post.status === 'PUBLISHED' ? 'Published' : 'Draft'}
              </Badge>
              <time
                dateTime={post.updatedAt}
                className="text-[13px] whitespace-nowrap text-ink-500"
              >
                Edited {formatDate(post.updatedAt.slice(0, 10))}
              </time>
            </li>
          ))}
        </ul>
      )}
    </BentoCard>
  );
}
