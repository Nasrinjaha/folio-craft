// Loading placeholder shaped like the post page. Provisional (docs/ui.md#shared-state-rules).
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

function Block({ className }: { className: string }) {
  return <Skeleton className={cn('bg-ink-100', className)} />;
}

export function PostSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-10">
      <span className="sr-only">Loading post…</span>
      <div aria-hidden="true" className="contents">
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5">
          <Block className="h-9 w-28" />
          <Block className="h-6 w-56" />
          <Block className="h-14 w-full" />
          <Block className="h-5 w-3/4" />
        </div>
        <Block className="aspect-[21/9] w-full rounded-2xl" />
        <div className="mx-auto flex w-full max-w-[680px] flex-col gap-4">
          <Block className="h-4 w-full" />
          <Block className="h-4 w-full" />
          <Block className="h-4 w-5/6" />
          <Block className="h-4 w-full" />
          <Block className="h-4 w-2/3" />
        </div>
      </div>
    </div>
  );
}
