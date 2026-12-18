import { ArrowRight, MapPin } from 'lucide-react';
import { Link } from 'react-router';

import { Badge } from '@/components/core/badge';
import { Icon } from '@/components/core/icon';
import { cn } from '@/lib/utils';

import type { PostImage } from './blog-card';
import { GRADIENT_FILLS, pickFill } from './fallback-fills';

export interface StoryCardProps {
  title: string;
  excerpt: string;
  /** Display date, e.g. "Sep 1, 2026". */
  date: string;
  /** The journal category, e.g. "Travel". */
  kind: string;
  location?: string | null;
  /** Repeats the title, so it's rendered with `alt=""`. */
  image?: PostImage | null;
  /** Index into the fallback gradients when there's no image. */
  tone?: number;
  /** Display text, e.g. "4 min read". */
  readTime: string;
  href: string;
}

/** A journal post (travel, daily life, stories). The title link is stretched over the card. */
export function StoryCard({
  title,
  excerpt,
  date,
  kind,
  location,
  image,
  tone = 0,
  readTime,
  href,
}: StoryCardProps) {
  return (
    <article className="group/card relative flex flex-col rounded-xl border border-subtle bg-white p-2 shadow-xs transition duration-base ease-out-soft focus-within:-translate-y-1 focus-within:shadow-md hover:-translate-y-1 hover:shadow-md">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg">
        {image ? (
          <img
            src={image.src}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-slow ease-out-soft group-hover/card:scale-105"
          />
        ) : (
          <div aria-hidden="true" className={cn('size-full', pickFill(GRADIENT_FILLS, tone))} />
        )}
        <div className="absolute top-3 left-3">
          <Badge tone="glass" size="sm">
            {kind}
          </Badge>
        </div>
      </div>

      <div className="flex flex-col gap-2 px-3 pt-4 pb-3">
        <p className="flex flex-wrap items-center gap-1.5">
          {location ? (
            <>
              <Icon icon={MapPin} size={14} className="text-accent-600" />
              <span className="text-[13px] font-semibold text-accent-600">{location}</span>
              <span aria-hidden="true" className="text-ink-500">
                ·
              </span>
            </>
          ) : null}
          <span className="font-mono text-xs text-ink-500">{date}</span>
        </p>

        <h3 className="text-[19px] leading-[1.3] font-bold text-ink-900">
          <Link
            to={href}
            className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:shadow-focus focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-primary-400 focus-visible:after:outline-solid"
          >
            {title}
          </Link>
        </h3>

        <p className="line-clamp-2 text-sm text-ink-500">{excerpt}</p>

        <div className="mt-1 flex items-center justify-between gap-4">
          {/* The title link already covers the card; this is the visual cue. */}
          <span
            aria-hidden="true"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700"
          >
            Read story
            <Icon
              icon={ArrowRight}
              size={16}
              className="transition-transform duration-fast ease-out-soft group-hover/card:translate-x-[3px]"
            />
          </span>
          {/* ink-500, not the design's ink-400 (fails AA): docs/ui.md deviation. */}
          <span className="text-[13px] text-ink-500">{readTime}</span>
        </div>
      </div>
    </article>
  );
}
