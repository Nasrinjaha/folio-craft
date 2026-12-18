// Post (/posts/:slug): one blog post or journal story (docs/ui.md#pages). Header (720px), 21:9 cover,
// blocks (680px), a subscribe band and "Keep reading". Missing or draft posts get a 404 view.
import { useEffect } from 'react';
import { useParams } from 'react-router';

import type { PostDetail } from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import { ErrorState } from '@/components/content/error-state';
import { NewsletterBand } from '@/components/content/newsletter-band';
import { SectionTitle } from '@/components/content/section-title';
import { BlockRenderer } from '@/components/post/block-renderer';
import { KeepReading } from '@/components/post/keep-reading';
import { PostCover } from '@/components/post/post-cover';
import { PostHeader } from '@/components/post/post-header';
import { PostSkeleton } from '@/components/post/post-skeleton';
import { isValidSlug, usePost, useRelatedPosts } from '@/hooks/queries';
import { cloudinaryUrl } from '@/lib/images';

const shell = 'mx-auto flex w-full max-w-container animate-fade-up flex-col px-6 py-section';

interface QueryState {
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
}

/** True until a request settles, including a "Try again" after an error. */
function isLoading(query: QueryState): boolean {
  return query.isPending || (query.isError && query.isFetching);
}

/** Title, description and Open Graph tags; React 19 hoists them into <head>. */
function PostHead({ post }: { post: PostDetail }) {
  const url = `${window.location.origin}/posts/${post.slug}`;
  const image = post.cover ? cloudinaryUrl(post.cover.secureUrl, 1200) : null;
  return (
    <>
      <title>{post.title}</title>
      <meta name="description" content={post.excerpt} />
      <meta property="og:type" content="article" />
      <meta property="og:title" content={post.title} />
      <meta property="og:description" content={post.excerpt} />
      <meta property="og:url" content={url} />
      {image ? <meta property="og:image" content={image} /> : null}
      {image && post.cover?.altText ? (
        <meta property="og:image:alt" content={post.cover.altText} />
      ) : null}
      <meta property="article:published_time" content={post.publishedAt} />
      <meta name="twitter:card" content={image ? 'summary_large_image' : 'summary'} />
    </>
  );
}

function PostNotFound() {
  return (
    <main className={`${shell} items-start gap-8`}>
      <title>Post not found</title>
      <meta name="robots" content="noindex" />
      <SectionTitle
        as="h1"
        size="h1"
        eyebrow="404"
        before="Post"
        accent="not found"
        description="This post doesn't exist or isn't published."
      />
      <div className="flex flex-wrap gap-3">
        <Button href="/blog" variant="secondary">
          All posts
        </Button>
        <Button href="/" variant="ghost">
          Back to home
        </Button>
      </div>
    </main>
  );
}

export default function PostPage() {
  const { slug } = useParams();
  const validSlug = isValidSlug(slug);

  // Both requests start together (skipped for a malformed slug).
  const post = usePost(slug);
  const related = useRelatedPosts(slug);

  // A Keep reading link swaps the post in place: start the new one at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  if (!validSlug || post.error?.code === 'POST_NOT_FOUND') return <PostNotFound />;

  if (isLoading(post)) {
    return (
      <main className={shell}>
        <title>Loading…</title>
        <PostSkeleton />
      </main>
    );
  }

  if (post.isError || !post.data) {
    return (
      <main className={shell}>
        <title>Post</title>
        <h1 className="sr-only">Post</h1>
        <ErrorState
          size="page"
          title="We couldn't load this post"
          message="Something went wrong on our side, or the connection dropped. Please try again."
          onRetry={() => void post.refetch()}
        />
      </main>
    );
  }

  const data = post.data;

  return (
    <main className={`${shell} gap-12`}>
      <PostHead post={data} />
      <PostHeader post={data} />
      <PostCover cover={data.cover} tone={data.id} />

      <article className="mx-auto flex w-full max-w-[680px] flex-col gap-6">
        {data.blocks.map((block) => (
          <BlockRenderer key={block.id} block={block} />
        ))}
      </article>

      <NewsletterBand
        source="POST"
        before="Enjoyed this? Get the"
        accent="next one"
        description="New posts and journal stories by email, now and then."
      />

      <KeepReading
        posts={related.data}
        loading={isLoading(related)}
        error={related.isError && !related.isFetching}
        onRetry={() => void related.refetch()}
      />
    </main>
  );
}
