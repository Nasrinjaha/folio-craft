import type { ReactNode } from 'react';

import { Button as ButtonPrimitive } from '@/components/ui/button';
import { focusRing } from '@/lib/focus';
import { cn } from '@/lib/utils';

export interface FilterPillProps {
  children: ReactNode;
  active?: boolean;
  /** Shown after the label, e.g. the published-post count from GET /api/v1/categories. */
  count?: number;
  onClick?: () => void;
}

export function FilterPill({ children, active = false, count, onClick }: FilterPillProps) {
  return (
    <ButtonPrimitive
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm transition-all duration-fast ease-out-soft',
        focusRing,
        active
          ? 'border-accent-600 bg-accent-600 font-semibold text-white hover:bg-accent-600 focus-visible:border-accent-600'
          : 'border-default bg-white font-medium text-ink-700 hover:border-ink-300 hover:bg-ink-50 focus-visible:border-default',
      )}
    >
      {children}
      {count === undefined ? null : <span className="font-mono text-xs opacity-70">{count}</span>}
    </ButtonPrimitive>
  );
}

export interface FilterPillGroupProps {
  /** Required: names the group for screen readers, e.g. "Filter by category". */
  label: string;
  children: ReactNode;
}

/** Wraps a row of FilterPills in a labelled `role="group"` (docs/ui.md#rules-by-area). */
export function FilterPillGroup({ label, children }: FilterPillGroupProps) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {children}
    </div>
  );
}
