import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router';

import { Icon } from '@/components/core/icon';
import { focusRing } from '@/lib/focus';
import { cn } from '@/lib/utils';

export interface PaginationProps {
  page: number;
  totalPages: number;
  /** The link for a page, e.g. "/blog?category=Engineering&page=2". */
  hrefFor: (page: number) => string;
  /** Called when a page link is followed, e.g. to scroll back to the list. */
  onNavigate?: () => void;
}

type Item = number | 'gap-start' | 'gap-end';

/** 1 … 4 5 6 … 12: every page when there are 7 or fewer, otherwise the ends and the neighbours. */
function pageItems(page: number, totalPages: number): Item[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const start = Math.max(2, Math.min(page - 1, totalPages - 4));
  const end = Math.min(totalPages - 1, Math.max(page + 1, 5));
  const items: Item[] = [1];
  if (start > 2) items.push('gap-start');
  for (let i = start; i <= end; i += 1) items.push(i);
  if (end < totalPages - 1) items.push('gap-end');
  items.push(totalPages);
  return items;
}

const base =
  'inline-flex h-10 min-w-10 items-center justify-center gap-1 rounded-full border px-3 text-sm transition duration-fast ease-out-soft';
const idle =
  'border-default bg-white font-medium text-ink-700 hover:border-ink-300 hover:bg-ink-50';
const current = 'border-accent-600 bg-accent-600 font-semibold text-white';
const disabled = 'border-default bg-white font-medium text-ink-700 opacity-45';

/**
 * Numbered page links. Provisional styling (docs/ui.md#pages): the design has no pagination yet,
 * so it reuses the FilterPill look. Renders nothing for a single page.
 */
export function Pagination({ page, totalPages, hrefFor, onNavigate }: PaginationProps) {
  if (totalPages <= 1) return null;

  const edge = (target: number, label: string, icon: typeof ChevronLeft, iconFirst: boolean) => {
    const content = (
      <>
        {iconFirst ? <Icon icon={icon} size={16} /> : null}
        {label}
        {iconFirst ? null : <Icon icon={icon} size={16} />}
      </>
    );
    return target < 1 || target > totalPages ? (
      <span aria-disabled="true" className={cn(base, disabled)}>
        {content}
      </span>
    ) : (
      <Link to={hrefFor(target)} onClick={onNavigate} className={cn(base, idle, focusRing)}>
        {content}
      </Link>
    );
  };

  return (
    <nav aria-label="Pagination" className="flex justify-center">
      <ul className="flex flex-wrap items-center justify-center gap-2">
        <li>{edge(page - 1, 'Previous', ChevronLeft, true)}</li>
        {pageItems(page, totalPages).map((item) =>
          typeof item === 'number' ? (
            <li key={item}>
              <Link
                to={hrefFor(item)}
                onClick={onNavigate}
                aria-current={item === page ? 'page' : undefined}
                aria-label={`Page ${item}`}
                className={cn(base, item === page ? current : idle, focusRing)}
              >
                {item}
              </Link>
            </li>
          ) : (
            <li key={item} aria-hidden="true" className="px-1 text-sm text-ink-500">
              …
            </li>
          ),
        )}
        <li>{edge(page + 1, 'Next', ChevronRight, false)}</li>
      </ul>
    </nav>
  );
}
