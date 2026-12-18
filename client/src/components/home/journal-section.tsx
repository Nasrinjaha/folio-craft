import type { ReactNode } from 'react';

import type { PostCard } from '@my-portfolio/shared';

import { StoryCard } from '@/components/blog/story-card';
import { EmptyNote } from '@/components/content/empty-note';
import { SectionTitle } from '@/components/content/section-title';
import { formatDate, formatReadTime } from '@/lib/format';

export interface JournalSectionProps {
  /** The stories, or a skeleton / error in their place. */
  posts?: PostCard[];
  children?: ReactNode;
}

/** "From my journal": SectionTitle + the latest StoryCards. */
export function JournalSection({ posts, children }: JournalSectionProps) {
  return (
    <section className="col-span-full flex flex-col gap-8 pt-6">
      <SectionTitle
        eyebrow="Journal"
        before="From my"
        accent="journal"
        size="h2"
        description="Travel, daily life and stories."
      />
      {posts && posts.length === 0 ? (
        <div className="rounded-xl border border-subtle bg-white p-8 shadow-sm">
          <EmptyNote>No stories yet.</EmptyNote>
        </div>
      ) : posts ? (
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-6">
          {posts.map((post, i) => (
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
      ) : (
        children
      )}
    </section>
  );
}
