// Blog (/blog): dark hero with the newsletter, category pills and a paginated BlogCard grid
// (docs/ui.md#pages). The category and page live in the URL: /blog?category=<name>&page=<n>.
import { useRef } from 'react';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router';

import { BlogCard } from '@/components/blog/blog-card';
import { BlogHero } from '@/components/blog/blog-hero';
import { BlogGridSkeleton, PillRowSkeleton } from '@/components/blog/blog-skeletons';
import { Button } from '@/components/core/button';
import { FilterPill, FilterPillGroup } from '@/components/core/filter-pill';
import { EmptyNote } from '@/components/content/empty-note';
import { ErrorState } from '@/components/content/error-state';
import { Pagination } from '@/components/content/pagination';
import { useCategories, usePostsPage } from '@/hooks/queries';
import { listSearch, readListParams } from '@/lib/list-params';
import { formatDate, formatReadTime } from '@/lib/format';

const PAGE_SIZE = 12;
const DESCRIPTION =
  'Technical writing: notes on building for the web, with the code to go with it.';

interface QueryState {
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
}

/** True until a request settles, including a "Try again" after an error. */
function isLoading(query: QueryState): boolean {
  return query.isPending || (query.isError && query.isFetching);
}

function sameName(a: string | null, b: string): boolean {
  return a !== null && a.localeCompare(b, undefined, { sensitivity: 'accent' }) === 0;
}

function EmptyPanel({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-xl border border-subtle bg-white p-8 shadow-sm">
      {children}
    </div>
  );
}

export default function BlogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { category, page } = readListParams(searchParams);
  const listRef = useRef<HTMLElement>(null);

  // Both requests start on the first render, in parallel.
  const categories = useCategories('BLOG');
  const posts = usePostsPage({
    type: 'BLOG',
    category: category ?? undefined,
    page,
    limit: PAGE_SIZE,
  });

  const categoryList = categories.data ?? [];
  // Show the stored capitalisation when the URL's name matches a category.
  const activeName = categoryList.find((item) => sameName(category, item.name))?.name ?? category;

  const selectCategory = (name: string | null) => {
    setSearchParams(listSearch({ category: name, page: 1 }));
  };
  const hrefFor = (target: number) => `/blog${listSearch({ category, page: target })}`;
  const scrollToList = () => listRef.current?.scrollIntoView({ block: 'start' });

  const postList = posts.data?.posts ?? null;
  const total = posts.data?.meta.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / (posts.data?.meta.limit ?? PAGE_SIZE)));
  const title = activeName ? `Blog — ${activeName}` : 'Blog';

  return (
    <main className="mx-auto flex w-full max-w-container animate-fade-up flex-col gap-12 px-6 py-section">
      <title>{title}</title>
      <meta name="description" content={DESCRIPTION} />

      <BlogHero />

      <section ref={listRef} aria-label="Posts" className="flex scroll-mt-6 flex-col gap-8">
        {isLoading(categories) ? (
          <PillRowSkeleton />
        ) : (
          <FilterPillGroup label="Filter by category">
            <FilterPill active={category === null} onClick={() => selectCategory(null)}>
              All Posts
            </FilterPill>
            {categoryList.map((item) => (
              <FilterPill
                key={item.id}
                active={sameName(category, item.name)}
                count={item.postCount}
                onClick={() => selectCategory(item.name)}
              >
                {item.name}
              </FilterPill>
            ))}
          </FilterPillGroup>
        )}

        {isLoading(posts) ? (
          <BlogGridSkeleton />
        ) : posts.isError || postList === null ? (
          <ErrorState
            title="Couldn't load the posts"
            message="Something went wrong on our side, or the connection dropped. Please try again."
            onRetry={() => void posts.refetch()}
          />
        ) : postList.length === 0 && page > 1 && total > 0 ? (
          <EmptyPanel>
            <EmptyNote>This page is empty.</EmptyNote>
            <Button href={hrefFor(1)} variant="secondary" size="sm">
              Go to page 1
            </Button>
          </EmptyPanel>
        ) : postList.length === 0 ? (
          <EmptyPanel>
            <EmptyNote>
              {category ? 'No posts in this category yet.' : 'No posts yet. Check back soon.'}
            </EmptyNote>
            {category ? (
              <Button variant="secondary" size="sm" onClick={() => selectCategory(null)}>
                All Posts
              </Button>
            ) : null}
          </EmptyPanel>
        ) : (
          <>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-6">
              {postList.map((post, i) => (
                <li key={post.id} className="flex [&>*]:flex-1">
                  <BlogCard
                    title={post.title}
                    excerpt={post.excerpt}
                    date={formatDate(post.publishedAt)}
                    category={post.category.name}
                    image={post.cover ? { src: post.cover.secureUrl } : null}
                    tone={i}
                    readTime={formatReadTime(post.readTimeMin)}
                    href={`/posts/${post.slug}`}
                  />
                </li>
              ))}
            </ul>
            <Pagination
              page={page}
              totalPages={totalPages}
              hrefFor={hrefFor}
              onNavigate={scrollToList}
            />
          </>
        )}
      </section>
    </main>
  );
}
