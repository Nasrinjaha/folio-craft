// Loading placeholders shaped like each Home section.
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

export function HeroSkeleton() {
  return (
    <Busy
      label="Loading profile…"
      className="col-span-full flex flex-col gap-6 rounded-2xl bg-hero p-[clamp(24px,5vw,56px)]"
    >
      <Block className="h-10 w-56 rounded-full" />
      <Block className="h-24 w-3/4 max-w-xl" />
      <Block className="h-5 w-64" />
      <Block className="h-5 w-full max-w-lg" />
      <div className="flex gap-3">
        <Block className="h-12 w-40" />
        <Block className="h-12 w-32" />
      </div>
    </Busy>
  );
}

export function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <Busy
      label="Loading…"
      className="flex flex-col gap-6 rounded-xl border border-subtle bg-white p-8 shadow-sm"
    >
      <Block className="h-7 w-32" />
      <div className="flex flex-col gap-3">
        {Array.from({ length: lines }, (_, i) => (
          <Block key={i} className={i === lines - 1 ? 'h-4 w-2/3' : 'h-4 w-full'} />
        ))}
      </div>
    </Busy>
  );
}

export function CarouselSkeleton() {
  return (
    <Busy label="Loading featured posts…" className="col-span-full">
      <Block className="h-[clamp(320px,32vw,380px)] w-full rounded-xl" />
    </Busy>
  );
}

export function StoryGridSkeleton() {
  return (
    <Busy
      label="Loading journal stories…"
      className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-6"
    >
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-xl border border-subtle bg-white p-2">
          <Block className="aspect-[4/3] w-full rounded-lg" />
          <Block className="mx-3 h-4 w-1/2" />
          <Block className="mx-3 mb-3 h-5 w-5/6" />
        </div>
      ))}
    </Busy>
  );
}
