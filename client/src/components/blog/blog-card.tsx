import { Link } from 'react-router';

import { Badge } from '@/components/core/badge';
import { cn } from '@/lib/utils';

import { pickFill, THUMBNAIL_FILLS } from './fallback-fills';

export interface PostImage {
  src: string;
}

export interface BlogCardProps {
  title: string;
  excerpt: string;
  /** Display date, e.g. "Nov 20, 2026". */
  date: string;
  category: string;
  /** Repeats the title, so it's rendered with `alt=""`. */
  image?: PostImage | null;
  /** Index into the fallback fills when there's no image. */
  tone?: number;
  /** Display text, e.g. "6 min read". */
  readTime: string;
  href: string;
}

/** A technical post. The title link is stretched over the whole card. */
export function BlogCard({
  title,
  excerpt,
  date,
  category,
  image,
  tone = 0,
  readTime,
  href,
}: BlogCardProps) {
  return (
    <article className="group/card relative flex flex-col gap-4 rounded-xl border border-subtle bg-white p-4 shadow-xs transition duration-base ease-out-soft focus-within:-translate-y-1 focus-within:shadow-md hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="size-28 shrink-0 overflow-hidden rounded-lg">
          {image ? (
            <img
              src={image.src}
              alt=""
              loading="lazy"
              className="size-full object-cover transition-transform duration-slow ease-out-soft group-hover/card:scale-105"
            />
          ) : (
            <div aria-hidden="true" className={cn('size-full', pickFill(THUMBNAIL_FILLS, tone))} />
          )}
        </div>
        <Badge tone="sky" size="sm">
          {category}
        </Badge>
      </div>

      <p className="font-mono text-xs text-ink-500">
        {date} · {readTime}
      </p>

      <h3 className="text-lg leading-[1.35] font-bold tracking-[-0.01em] text-ink-900 transition-colors duration-fast group-hover/card:text-accent-800">
        <Link
          to={href}
          className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:shadow-focus focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-primary-400 focus-visible:after:outline-solid"
        >
          {title}
        </Link>
      </h3>

      <p className="line-clamp-2 text-sm text-ink-500">{excerpt}</p>
    </article>
  );
}
