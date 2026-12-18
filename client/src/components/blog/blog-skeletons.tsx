// Loading placeholders for the Blog list, shaped like the pill row and BlogCards.
// Provisional (docs/ui.md#shared-state-rules): the design has no skeleton yet.
import type { ReactNode } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

function Block({ className }: { className: string }) {
  return <Skeleton className={cn('bg-ink-100', className)} />;
}

function Busy({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="contents">
        {children}
      </div>
    </div>
  );
}

const PILL_WIDTHS = ['w-24', 'w-28', 'w-20', 'w-32'];

export function PillRowSkeleton() {
  return (
    <Busy label="Loading categories…" className="flex flex-wrap gap-2">
      {PILL_WIDTHS.map((width) => (
        <Block key={width} className={cn('h-10 rounded-full', width)} />
      ))}
    </Busy>
  );
}

export function BlogGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <Busy
      label="Loading posts…"
      className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-6"
    >
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="flex flex-col gap-4 rounded-xl border border-subtle bg-white p-4 shadow-xs"
        >
          <div className="flex items-start justify-between gap-4">
            <Block className="size-28 rounded-lg" />
            <Block className="h-6 w-20 rounded-full" />
          </div>
          <Block className="h-3 w-32" />
          <Block className="h-5 w-5/6" />
          <Block className="h-4 w-full" />
        </div>
      ))}
    </Busy>
  );
}
