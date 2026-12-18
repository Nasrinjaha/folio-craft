import { Check } from 'lucide-react';

import type { MediaLibraryItem } from '@my-portfolio/shared';

import { ErrorState } from '@/components/content/error-state';
import { Badge } from '@/components/core/badge';
import { Button } from '@/components/core/button';
import { Icon } from '@/components/core/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { focusRing } from '@/lib/focus';
import { cloudinaryUrl } from '@/lib/images';
import { cn } from '@/lib/utils';

import { isMediaUsed, useMediaLibrary } from '../../hooks/use-media';

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3';

/** A readable name for an image button: its alt text, else the file name. */
function mediaLabel(item: Pick<MediaLibraryItem, 'altText' | 'cloudinaryPublicId'>): string {
  return item.altText || item.cloudinaryPublicId.split('/').pop() || 'Image';
}

export interface MediaGridProps {
  items: MediaLibraryItem[];
  selectedId: number | null;
  onSelect: (item: MediaLibraryItem) => void;
}

/** Square thumbnails as toggle buttons; "Used" marks images referenced anywhere. */
export function MediaGrid({ items, selectedId, onSelect }: MediaGridProps) {
  return (
    <ul className={GRID}>
      {items.map((item) => {
        const selected = item.id === selectedId;
        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onSelect(item)}
              aria-pressed={selected}
              aria-label={mediaLabel(item)}
              className={cn(
                'relative block aspect-square w-full overflow-hidden rounded-lg border-2 bg-ink-50 transition duration-fast ease-out-soft',
                focusRing,
                selected ? 'border-accent-600' : 'border-transparent hover:border-ink-300',
              )}
            >
              <img
                src={cloudinaryUrl(item.secureUrl, 320)}
                alt=""
                loading="lazy"
                decoding="async"
                width={item.width}
                height={item.height}
                className="size-full object-cover"
              />
              {isMediaUsed(item.usedIn) ? (
                <span className="absolute bottom-2 left-2">
                  <Badge tone="glass" size="sm">
                    Used
                  </Badge>
                </span>
              ) : null}
              {selected ? (
                <span className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-accent-600 text-white">
                  <Icon icon={Check} size={14} />
                </span>
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export interface MediaLibraryGridProps {
  selectedId: number | null;
  onSelect: (item: MediaLibraryItem) => void;
  emptyMessage?: string;
}

/** The library grid with its loading, error, empty and "Load more" states. */
export function MediaLibraryGrid({
  selectedId,
  onSelect,
  emptyMessage = 'Upload your first image.',
}: MediaLibraryGridProps) {
  const library = useMediaLibrary();

  if (library.isPending) {
    return (
      <div className={GRID} role="status" aria-label="Loading images">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="aspect-square rounded-lg bg-ink-100" />
        ))}
      </div>
    );
  }

  if (library.isError && library.items.length === 0) {
    return (
      <ErrorState
        title="Couldn't load the images"
        message="Check your connection and try again."
        onRetry={() => void library.refetch()}
      />
    );
  }

  if (library.items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-default bg-white px-6 py-10 text-center">
        <p className="font-semibold text-ink-900">No images yet</p>
        <p className="mt-1 text-sm text-ink-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <MediaGrid items={library.items} selectedId={selectedId} onSelect={onSelect} />
      {library.hasNextPage ? (
        <div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void library.fetchNextPage()}
            disabled={library.isFetchingNextPage}
          >
            {library.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
