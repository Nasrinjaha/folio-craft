import { Download, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router';

import type { SubscriberSource } from '@my-portfolio/shared';

import { ErrorState } from '@/components/content/error-state';
import { Pagination } from '@/components/content/pagination';
import { Button } from '@/components/core/button';
import { FilterPill, FilterPillGroup } from '@/components/core/filter-pill';
import { Input } from '@/components/forms/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

import { SubscribersTable } from '../components/subscribers/subscribers-table';
import type { SubscriberListFilters } from '../hooks/use-admin-subscribers';
import {
  SOURCE_LABEL,
  useAdminSubscribers,
  useExportSubscribers,
} from '../hooks/use-admin-subscribers';

const SOURCES: SubscriberSource[] = ['BLOG', 'POST', 'ABOUT'];
const SEARCH_DELAY_MS = 300;
const numberFormat = new Intl.NumberFormat('en');

/** Filters live in the URL: ?q=gmail&active=true&source=blog&page=2. */
function readFilters(params: URLSearchParams): SubscriberListFilters {
  const active = params.get('active');
  const source = params.get('source')?.toUpperCase();
  const page = Number(params.get('page'));
  return {
    q: params.get('q')?.trim() || undefined,
    active: active === 'true' ? true : active === 'false' ? false : undefined,
    source: SOURCES.includes(source as SubscriberSource) ? (source as SubscriberSource) : undefined,
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

function writeFilters(filters: SubscriberListFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.active !== undefined) params.set('active', String(filters.active));
  if (filters.source) params.set('source', filters.source.toLowerCase());
  if (filters.page && filters.page > 1) params.set('page', String(filters.page));
  return params;
}

/** <admin>/subscribers: the newsletter list with search, filters and CSV export. */
export function SubscribersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readFilters(searchParams);
  const subscribers = useAdminSubscribers(filters);
  const exporter = useExportSubscribers();
  const [search, setSearch] = useState(filters.q ?? '');

  // Any change of filter starts again at page 1.
  function update(next: Partial<SubscriberListFilters>) {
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

  const filtered = Boolean(filters.q || filters.active !== undefined || filters.source);
  const meta = subscribers.data?.meta;
  const matching = meta?.total ?? 0;

  function clearFilters() {
    setSearch('');
    setSearchParams({}, { replace: true });
  }

  let content;
  if (subscribers.isPending) {
    content = (
      <div role="status" aria-label="Loading subscribers" className="flex flex-col gap-2">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-12 rounded-lg bg-ink-100" />
        ))}
      </div>
    );
  } else if (subscribers.isError) {
    content = (
      <ErrorState
        title="Couldn't load the subscribers"
        message="Check your connection and try again."
        onRetry={() => void subscribers.refetch()}
      />
    );
  } else if (subscribers.data.data.length === 0) {
    content =
      filtered || (meta?.counts.all ?? 0) > 0 ? (
        <EmptyState title="No subscribers match" text="Try another search or filter.">
          <Button size="sm" variant="secondary" onClick={clearFilters}>
            Clear filters
          </Button>
        </EmptyState>
      ) : (
        <EmptyState
          title="No subscribers yet"
          text="Sign-ups from the newsletter forms on the blog, posts and About page appear here."
        />
      );
  } else {
    const totalPages = meta ? Math.max(1, Math.ceil(meta.total / meta.limit)) : 1;
    content = (
      <div className={cn('flex flex-col gap-6', subscribers.isPlaceholderData && 'opacity-60')}>
        <SubscribersTable subscribers={subscribers.data.data} />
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

  const exportLabel = exporter.isPending
    ? 'Exporting…'
    : filtered
      ? `Export ${numberFormat.format(matching)} ${matching === 1 ? 'subscriber' : 'subscribers'}`
      : 'Export CSV';

  return (
    <div className="flex max-w-[1200px] flex-col gap-6">
      <title>Subscribers · Admin</title>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-h3 font-bold tracking-snug text-ink-900">Subscribers</h1>
          <p className="text-sm text-ink-500" aria-live="polite">
            {meta
              ? `${numberFormat.format(meta.counts.active)} active of ${numberFormat.format(meta.counts.all)} subscribers`
              : 'Newsletter sign-ups. Deactivated subscribers are kept, never deleted.'}
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          iconLeft={Download}
          disabled={exporter.isPending || !meta || matching === 0}
          onClick={() => exporter.mutate(filters)}
        >
          {exportLabel}
        </Button>
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-subtle bg-white p-4">
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <FilterPillGroup label="Filter by status">
            <FilterPill
              active={filters.active === undefined}
              onClick={() => update({ active: undefined })}
            >
              All
            </FilterPill>
            <FilterPill active={filters.active === true} onClick={() => update({ active: true })}>
              Active
            </FilterPill>
            <FilterPill active={filters.active === false} onClick={() => update({ active: false })}>
              Inactive
            </FilterPill>
          </FilterPillGroup>
          <FilterPillGroup label="Filter by source">
            <FilterPill active={!filters.source} onClick={() => update({ source: undefined })}>
              All sources
            </FilterPill>
            {SOURCES.map((source) => (
              <FilterPill
                key={source}
                active={filters.source === source}
                onClick={() => update({ source })}
              >
                {SOURCE_LABEL[source]}
              </FilterPill>
            ))}
          </FilterPillGroup>
        </div>
        <Input
          label="Search emails"
          type="search"
          icon={Search}
          value={search}
          maxLength={100}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <section aria-label="Subscribers">{content}</section>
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
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-default bg-white px-6 py-10 text-center">
      <p className="font-semibold text-ink-900">{title}</p>
      <p className="text-sm text-ink-500">{text}</p>
      {children}
    </div>
  );
}
