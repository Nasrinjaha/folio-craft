// About (/about): intro with photo and facts, "My story", the journal filtered by kind, and a
// newsletter band (docs/ui.md#pages). The journal filter lives in the URL: ?category=<kind>&page=<n>.
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { useLocation, useSearchParams } from 'react-router';

import { AboutIntro } from '@/components/about/about-intro';
import { IntroSkeleton, StorySkeleton } from '@/components/about/about-skeletons';
import { MyStory } from '@/components/about/my-story';
import { PillRowSkeleton } from '@/components/blog/blog-skeletons';
import { StoryCard } from '@/components/blog/story-card';
import { Button } from '@/components/core/button';
import { FilterPill, FilterPillGroup } from '@/components/core/filter-pill';
import { EmptyNote } from '@/components/content/empty-note';
import { ErrorState } from '@/components/content/error-state';
import { NewsletterBand } from '@/components/content/newsletter-band';
import { Pagination } from '@/components/content/pagination';
import { SectionTitle } from '@/components/content/section-title';
import { StoryGridSkeleton } from '@/components/home/home-skeletons';
import { useCategories, usePostsPage, useProfile } from '@/hooks/queries';
import { usePrefersReducedMotion } from '@/hooks/use-prefers-reduced-motion';
import { formatDate, formatReadTime } from '@/lib/format';
import { listSearch, readListParams } from '@/lib/list-params';

const PAGE_SIZE = 9;
const DEFAULT_DESCRIPTION =
  'About me: my story, what I do, and journal stories from travel and daily life.';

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

export default function AboutPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { category, page } = readListParams(searchParams);
  const journalRef = useRef<HTMLElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const { hash, key } = useLocation();

  // Links to /about#journal (the post page's "Back to journal", journal pagination) land on the
  // journal: the router doesn't scroll to hashes by itself.
  useEffect(() => {
    if (hash === '#journal') journalRef.current?.scrollIntoView({ block: 'start' });
  }, [hash, key]);

  // All three requests start on the first render, in parallel.
  const profile = useProfile();
  const categories = useCategories('JOURNAL');
  const stories = usePostsPage({
    type: 'JOURNAL',
    category: category ?? undefined,
    page,
    limit: PAGE_SIZE,
  });

  const owner = profile.data;
  const categoryList = categories.data ?? [];
  const storyList = stories.data?.posts ?? null;
  const total = stories.data?.meta.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / (stories.data?.meta.limit ?? PAGE_SIZE)));

  const selectCategory = (name: string | null) => {
    setSearchParams(listSearch({ category: name, page: 1 }));
  };
  const hrefFor = (target: number) => `/about${listSearch({ category, page: target })}#journal`;
  const scrollToJournal = () => {
    const section = journalRef.current;
    if (!section) return;
    section.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    section.focus({ preventScroll: true });
  };

  const title = owner?.name ? `About — ${owner.name}` : 'About';
  const description = owner?.tagline || DEFAULT_DESCRIPTION;
  const notSetUp = profile.error?.code === 'PROFILE_NOT_FOUND';

  return (
    <main className="mx-auto flex w-full max-w-container animate-fade-up flex-col gap-section px-6 py-section">
      <title>{title}</title>
      <meta name="description" content={description} />

      {isLoading(profile) ? (
        <>
          <IntroSkeleton />
          <StorySkeleton />
        </>
      ) : owner ? (
        <>
          <AboutIntro profile={owner} onReadJournal={scrollToJournal} />
          <MyStory profile={owner} />
        </>
      ) : (
        <>
          {/* The page keeps one h1 even when the profile can't load. */}
          <h1 className="sr-only">About</h1>
          <ErrorState
            size="page"
            title={notSetUp ? "This page isn't set up yet" : "We couldn't load this page"}
            message={
              notSetUp
                ? 'Check back soon.'
                : 'Something went wrong on our side, or the connection dropped. Please try again.'
            }
            onRetry={notSetUp ? undefined : () => void profile.refetch()}
          />
        </>
      )}

      <section
        id="journal"
        ref={journalRef}
        tabIndex={-1}
        aria-labelledby="journal-title"
        className="flex scroll-mt-6 flex-col gap-8 outline-none"
      >
        <div id="journal-title">
          <SectionTitle
            eyebrow="Journal"
            before="From my"
            accent="journal"
            size="h2"
            description="Travel, daily life and stories."
          />
        </div>

        {isLoading(categories) ? (
          <PillRowSkeleton />
        ) : (
          <FilterPillGroup label="Filter stories by kind">
            <FilterPill active={category === null} onClick={() => selectCategory(null)}>
              All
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

        {isLoading(stories) ? (
          <StoryGridSkeleton />
        ) : stories.isError || storyList === null ? (
          <ErrorState
            title="Couldn't load the journal"
            message="Something went wrong on our side, or the connection dropped. Please try again."
            onRetry={() => void stories.refetch()}
          />
        ) : storyList.length === 0 && page > 1 && total > 0 ? (
          <EmptyPanel>
            <EmptyNote>This page is empty.</EmptyNote>
            <Button href={hrefFor(1)} variant="secondary" size="sm">
              Go to page 1
            </Button>
          </EmptyPanel>
        ) : storyList.length === 0 ? (
          <EmptyPanel>
            <EmptyNote>
              {category ? 'No stories in this category yet.' : 'No stories yet. Check back soon.'}
            </EmptyNote>
            {category ? (
              <Button variant="secondary" size="sm" onClick={() => selectCategory(null)}>
                All stories
              </Button>
            ) : null}
          </EmptyPanel>
        ) : (
          <>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-6">
              {storyList.map((post, i) => (
                <li key={post.id} className="flex">
                  <StoryCard
                    title={post.title}
                    excerpt={post.excerpt}
                    date={formatDate(post.publishedAt)}
                    kind={post.category.name}
                    location={post.location}
                    image={post.cover ? { src: post.cover.secureUrl } : null}
                    tone={i}
                    readTime={formatReadTime(post.readTimeMin)}
                    href={`/posts/${post.slug}`}
                  />
                </li>
              ))}
            </ul>
            <Pagination page={page} totalPages={totalPages} hrefFor={hrefFor} />
          </>
        )}
      </section>

      <NewsletterBand
        source="ABOUT"
        before="Stories in your"
        accent="inbox"
        description="New journal entries and posts, now and then.."
      />
    </main>
  );
}
