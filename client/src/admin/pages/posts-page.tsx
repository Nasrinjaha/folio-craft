import { Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useResolvedPath, useSearchParams } from 'react-router';

import type { PostStatus, PostType } from '@my-portfolio/shared';

import { ErrorState } from '@/components/content/error-state';
import { Pagination } from '@/components/content/pagination';
import { Button } from '@/components/core/button';
import { FilterPill, FilterPillGroup } from '@/components/core/filter-pill';
import { Input } from '@/components/forms/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

import { borderFor, controlClass, labelClass } from '../components/posts/field-styles';
import { PostsTable } from '../components/posts/posts-table';
import type { PostListFilters } from '../hooks/use-admin-posts';
import { useAdminPosts } from '../hooks/use-admin-posts';
import { SECTION_LABEL, useAdminCategories } from '../hooks/use-categories';

const STATUS_LABEL: Record<PostStatus, string> = { DRAFT: 'Drafts', PUBLISHED: 'Published' };
const STATUSES: PostStatus[] = ['DRAFT', 'PUBLISHED'];
const TYPES: PostType[] = ['BLOG', 'JOURNAL'];
const SEARCH_DELAY_MS = 300;

/** Filters live in the URL: ?status=draft&type=journal&category=3&q=kyoto&page=2. */
function readFilters(params: URLSearchParams): PostListFilters {
  const status = params.get('status')?.toUpperCase();
  const type = params.get('type')?.toUpperCase();
  const categoryId = Number(params.get('category'));
  const page = Number(params.get('page'));
  return {
    status: status === 'DRAFT' || status === 'PUBLISHED' ? status : undefined,
    type: type === 'BLOG' || type === 'JOURNAL' ? type : undefined,
    // A category only makes sense within a type.
    categoryId:
      (type === 'BLOG' || type === 'JOURNAL') && Number.isInteger(categoryId) && categoryId > 0
        ? categoryId
        : undefined,
    q: params.get('q')?.trim() || undefined,
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

function writeFilters(filters: PostListFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status.toLowerCase());
  if (filters.type) params.set('type', filters.type.toLowerCase());
  if (filters.categoryId) params.set('category', String(filters.categoryId));
  if (filters.q) params.set('q', filters.q);
  if (filters.page && filters.page > 1) params.set('page', String(filters.page));
  return params;
}

/** <admin>/posts: every post, drafts included, with filters and search (docs/admin.md#posts). */
export function PostsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readFilters(searchParams);
  const posts = useAdminPosts(filters);
  const categories = useAdminCategories(filters.type ?? 'BLOG');
  const [search, setSearch] = useState(filters.q ?? '');
  // The Button only routes in-app for absolute paths.
  const newPostHref = useResolvedPath('new').pathname;

  // Any change of filter starts again at page 1.
  function update(next: Partial<PostListFilters>) {
    setSearchParams(writeFilters({ ...filters, page: 1, ...next }), { replace: true });
  }

  const q = filters.q ?? '';
  useEffect(() => {
    const value = search.trim();
    if (value === q) return;
    const timer = window.setTimeout(() => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (value) next.set('q', value);
          else next.delete('q');
          next.delete('page');
          return next;
        },
        { replace: true },
      );
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [search, q, setSearchParams]);

  const filtered = Boolean(filters.status || filters.type || filters.categoryId || filters.q);

  function clearFilters() {
    setSearch('');
    setSearchParams({}, { replace: true });
  }

  let content;
  if (posts.isPending) {
    content = (
      <div role="status" aria-label="Loading posts" className="flex flex-col gap-2">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-14 rounded-lg bg-ink-100" />
        ))}
      </div>
    );
  } else if (posts.isError) {
    content = (
      <ErrorState
        title="Couldn't load the posts"
        message="Check your connection and try again."
        onRetry={() => void posts.refetch()}
      />
    );
  } else if (posts.data.data.length === 0) {
    content = filtered ? (
      <EmptyState title="No posts match these filters" text="Try another search or filter.">
        <Button size="sm" variant="secondary" onClick={clearFilters}>
          Clear filters
        </Button>
      </EmptyState>
    ) : (
      <EmptyState title="No posts yet" text="Write your first blog post or journal entry.">
        <Button size="sm" iconLeft={Plus} href={newPostHref}>
          New post
        </Button>
      </EmptyState>
    );
  } else {
    const meta = posts.data.meta;
    const totalPages = meta ? Math.max(1, Math.ceil(meta.total / meta.limit)) : 1;
    content = (
      <div className={cn('flex flex-col gap-6', posts.isPlaceholderData && 'opacity-60')}>
        <PostsTable posts={posts.data.data} />
        {totalPages > 1 ? (
          <Pagination
            page={filters.page ?? 1}
            totalPages={totalPages}
            hrefFor={(page) => {
              const query = writeFilters({ ...filters, page }).toString();
              return query ? `?${query}` : '?';
            }}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex max-w-[1200px] flex-col gap-6">
      <title>Posts · Admin</title>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-h3 font-bold tracking-snug text-ink-900">Posts</h1>
          <p className="text-sm text-ink-500">Blog posts and journal entries, drafts included.</p>
        </div>
        <Button size="sm" iconLeft={Plus} href={newPostHref}>
          New post
        </Button>
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-subtle bg-white p-4">
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <FilterPillGroup label="Filter by status">
            <FilterPill active={!filters.status} onClick={() => update({ status: undefined })}>
              All
            </FilterPill>
            {STATUSES.map((status) => (
              <FilterPill
                key={status}
                active={filters.status === status}
                onClick={() => update({ status })}
              >
                {STATUS_LABEL[status]}
              </FilterPill>
            ))}
          </FilterPillGroup>
          <FilterPillGroup label="Filter by type">
            <FilterPill
              active={!filters.type}
              onClick={() => update({ type: undefined, categoryId: undefined })}
            >
              All types
            </FilterPill>
            {TYPES.map((type) => (
              <FilterPill
                key={type}
                active={filters.type === type}
                onClick={() => update({ type, categoryId: undefined })}
              >
                {SECTION_LABEL[type]}
              </FilterPill>
            ))}
          </FilterPillGroup>
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_260px]">
          <Input
            label="Search titles"
            type="search"
            icon={Search}
            value={search}
            maxLength={100}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="flex flex-col gap-2">
            <label htmlFor="posts-category" className={labelClass}>
              Category
            </label>
            <select
              id="posts-category"
              className={cn(controlClass, borderFor(undefined))}
              disabled={!filters.type || categories.isPending}
              value={filters.categoryId ? String(filters.categoryId) : ''}
              onChange={(event) => update({ categoryId: Number(event.target.value) || undefined })}
            >
              <option value="">{filters.type ? 'All categories' : 'Pick a type first'}</option>
              {filters.type
                ? categories.data?.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))
                : null}
            </select>
          </div>
        </div>
      </div>

      <section aria-label="Posts">{content}</section>
    </div>
  );
}

function EmptyState({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-default bg-white px-6 py-10 text-center">
      <p className="font-semibold text-ink-900">{title}</p>
      <p className="text-sm text-ink-500">{text}</p>
      {children}
    </div>
  );
}
