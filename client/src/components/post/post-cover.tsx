import type { MediaImage } from '@my-portfolio/shared';

import { GRADIENT_FILLS, pickFill } from '@/components/blog/fallback-fills';
import { cloudinarySrcSet, cloudinaryUrl } from '@/lib/images';
import { cn } from '@/lib/utils';

const COVER_WIDTHS = [720, 1080, 1440, 2160] as const;

export interface PostCoverProps {
  cover: MediaImage | null;
  /** Picks the placeholder gradient when there is no cover. */
  tone: number;
}

/**
 * The 21:9 cover. It's the largest element above the fold, so it loads eagerly with high priority
 * (lazy loading it would delay LCP); body images load lazily instead.
 */
export function PostCover({ cover, tone }: PostCoverProps) {
  return (
    <div className="aspect-[21/9] w-full overflow-hidden rounded-2xl">
      {cover ? (
        <img
          src={cloudinaryUrl(cover.secureUrl, 1440)}
          srcSet={cloudinarySrcSet(cover.secureUrl, COVER_WIDTHS)}
          sizes="(min-width: 1248px) 1200px, 100vw"
          width={cover.width || undefined}
          height={cover.height || undefined}
          alt={cover.altText}
          fetchPriority="high"
          decoding="async"
          className="size-full object-cover"
        />
      ) : (
        <div aria-hidden="true" className={cn('size-full', pickFill(GRADIENT_FILLS, tone))} />
      )}
    </div>
  );
}
