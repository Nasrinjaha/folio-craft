import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FocusEvent, KeyboardEvent } from 'react';

import { Badge } from '@/components/core/badge';
import { Icon } from '@/components/core/icon';
import { IconButton } from '@/components/core/icon-button';
import { usePrefersReducedMotion } from '@/hooks/use-prefers-reduced-motion';
import { focusRing } from '@/lib/focus';
import { cn } from '@/lib/utils';

import type { PostImage } from './blog-card';
import { GRADIENT_FILLS, pickFill } from './fallback-fills';

export interface FeaturedPost {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  /** Display date, e.g. "Nov 20, 2026". */
  date: string;
  image?: PostImage | null;
}

export interface FeaturedCarouselProps {
  posts: FeaturedPost[];
  /** Milliseconds between slides; 0 turns autoplay off. */
  autoPlay?: number;
  onOpen: (slug: string) => void;
  /** Accessible name of the carousel. */
  label?: string;
}

const SLIDE_BACKGROUNDS = ['bg-lavender-100', 'bg-accent-100', 'bg-primary-100'] as const;

export function FeaturedCarousel({
  posts,
  autoPlay = 6000,
  onOpen,
  label = 'Featured posts',
}: FeaturedCarouselProps) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const count = posts.length;
  const current = count > 0 ? index % count : 0;
  const autoplayOn = autoPlay > 0 && count > 1 && !reducedMotion && !hovered && !focused;

  useEffect(() => {
    if (!autoplayOn) return undefined;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % count);
    }, autoPlay);
    return () => window.clearInterval(id);
  }, [autoplayOn, autoPlay, count]);

  if (count === 0) return null;

  const goTo = (next: number) => setIndex(((next % count) + count) % count);
  const previous = () => goTo(current - 1);
  const next = () => goTo(current + 1);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      next();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      previous();
    }
  };

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={handleBlur}
    >
      <div className="overflow-hidden rounded-xl">
        <div
          aria-live={autoplayOn ? 'off' : 'polite'}
          className="flex transition-transform duration-slow ease-out-soft"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {posts.map((post, i) => (
            <div
              key={post.slug}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              // Hidden slides can't be focused or read.
              inert={i !== current}
              className={cn(
                'grid w-full shrink-0 grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-8 p-[clamp(16px,3vw,32px)]',
                pickFill(SLIDE_BACKGROUNDS, i),
              )}
            >
              <div className="flex flex-col justify-center gap-4">
                <div className="flex flex-wrap gap-2">
                  <Badge tone="ink" size="sm">
                    Featured
                  </Badge>
                  <Badge tone="outline" size="sm">
                    {post.category}
                  </Badge>
                </div>
                <h3 className="text-[clamp(24px,3vw,32px)] leading-[1.1] font-bold tracking-tight text-ink-900">
                  {post.title}
                </h3>
                <p className="max-w-[440px] text-base text-ink-700">{post.excerpt}</p>
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    aria-label={`Read article: ${post.title}`}
                    onClick={() => onOpen(post.slug)}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-sm text-[15px] font-semibold text-primary-700 hover:underline',
                      focusRing,
                    )}
                  >
                    Read article
                    <Icon icon={ArrowUpRight} size={16} />
                  </button>
                  <span className="font-mono text-[13px] text-ink-500">{post.date}</span>
                </div>
              </div>
              <div className="min-h-[clamp(200px,24vw,280px)] overflow-hidden rounded-lg">
                {post.image ? (
                  <img src={post.image.src} alt="" className="size-full object-cover" />
                ) : (
                  <div
                    aria-hidden="true"
                    className={cn('size-full', pickFill(GRADIENT_FILLS, i))}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {posts.map((post, i) => (
            <button
              key={post.slug}
              type="button"
              aria-label={`Slide ${i + 1}`}
              aria-current={i === current ? 'true' : undefined}
              onClick={() => goTo(i)}
              className={cn(
                'h-2 rounded-full transition-[width,background-color] duration-base ease-out-soft',
                focusRing,
                i === current ? 'w-8 bg-accent-600' : 'w-2 bg-ink-200 hover:bg-ink-300',
              )}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <IconButton
            icon={ChevronLeft}
            label="Previous slide"
            variant="outline"
            onClick={previous}
          />
          <IconButton icon={ChevronRight} label="Next slide" variant="primary" onClick={next} />
        </div>
      </div>
    </section>
  );
}
