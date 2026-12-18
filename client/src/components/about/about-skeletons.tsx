// Loading placeholders for the About intro and story.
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

export function IntroSkeleton() {
  return (
    <Busy
      label="Loading profile…"
      className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,400px),1fr))] items-center gap-12"
    >
      <div className="flex flex-col gap-6">
        <Block className="h-16 w-3/4" />
        <Block className="h-5 w-full max-w-lg" />
        <Block className="h-5 w-2/3" />
        <div className="flex flex-wrap gap-2">
          <Block className="h-10 w-36 rounded-full" />
          <Block className="h-10 w-40 rounded-full" />
          <Block className="h-10 w-32 rounded-full" />
        </div>
        <div className="flex gap-3">
          <Block className="h-12 w-44" />
          <Block className="h-12 w-28" />
        </div>
      </div>
      <Block className="aspect-[4/5] w-full max-w-[460px] justify-self-center rounded-2xl" />
    </Busy>
  );
}

export function StorySkeleton() {
  return (
    <Busy label="Loading story…" className="flex max-w-[680px] flex-col gap-4">
      <Block className="h-8 w-48 rounded-full" />
      <Block className="h-10 w-72" />
      <Block className="h-4 w-full" />
      <Block className="h-4 w-full" />
      <Block className="h-4 w-5/6" />
    </Busy>
  );
}
