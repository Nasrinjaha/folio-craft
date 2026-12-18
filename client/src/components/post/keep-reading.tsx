import type { PostCard } from '@my-portfolio/shared';

import { BlogCard } from '@/components/blog/blog-card';
import { StoryCard } from '@/components/blog/story-card';
import { ErrorState } from '@/components/content/error-state';
import { SectionTitle } from '@/components/content/section-title';
import { StoryGridSkeleton } from '@/components/home/home-skeletons';
import { formatDate, formatReadTime } from '@/lib/format';

export interface KeepReadingProps {
  posts: PostCard[] | undefined;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

/** "Keep reading": up to 3 related posts. Hidden when there are none. */
export function KeepReading({ posts, loading, error, onRetry }: KeepReadingProps) {
  const related = posts?.slice(0, 3) ?? [];
  if (!loading && !error && related.length === 0) return null;

  return (
    <section className="flex flex-col gap-8">
      <SectionTitle before="Keep" accent="reading" size="h2" />
      {loading ? (
        <StoryGridSkeleton />
      ) : error ? (
        <ErrorState title="Couldn't load more posts" onRetry={onRetry} />
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-6">
          {related.map((post, i) => (
            <li key={post.id} className="flex [&>*]:flex-1">
              {post.postType === 'JOURNAL' ? (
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
              ) : (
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
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
