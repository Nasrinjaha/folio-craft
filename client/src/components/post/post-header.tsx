import { ArrowLeft, MapPin } from 'lucide-react';

import type { PostDetail } from '@my-portfolio/shared';

import { Badge } from '@/components/core/badge';
import { Button } from '@/components/core/button';
import { Icon } from '@/components/core/icon';
import { formatDate, formatReadTime } from '@/lib/format';

export interface PostHeaderProps {
  post: Pick<
    PostDetail,
    'title' | 'excerpt' | 'postType' | 'publishedAt' | 'readTimeMin' | 'location' | 'category'
  >;
}

/** The post header column (max 720px): back link, badge, location, meta, title and excerpt. */
export function PostHeader({ post }: PostHeaderProps) {
  const journal = post.postType === 'JOURNAL';

  return (
    <header className="mx-auto flex w-full max-w-[720px] flex-col items-start gap-5">
      <Button
        href={journal ? '/about#journal' : '/blog'}
        variant="ghost"
        size="sm"
        iconLeft={ArrowLeft}
      >
        {journal ? 'Back to journal' : 'All posts'}
      </Button>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Badge tone="sky" size="sm">
          {post.category.name}
        </Badge>
        {journal && post.location ? (
          <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent-600">
            <Icon icon={MapPin} size={14} />
            {post.location}
          </span>
        ) : null}
        <span className="font-mono text-xs text-ink-500">
          {formatDate(post.publishedAt)} · {formatReadTime(post.readTimeMin)}
        </span>
      </div>

      <h1 className="text-h1 leading-[1.1] font-bold tracking-tight text-ink-900">{post.title}</h1>
      {post.excerpt ? (
        <p className="text-[19px] leading-[1.6] text-ink-700">{post.excerpt}</p>
      ) : null}
    </header>
  );
}
