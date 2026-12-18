import { RotateCw } from 'lucide-react';

import { Button } from '@/components/core/button';

export interface LoadNoticeProps {
  onRetry: () => void;
}

/**
 * One slim notice above the Home grid when some content couldn't load. The page keeps its full
 * layout with fallback text, so this is the only sign of the failure.
 * Provisional (docs/ui.md#shared-state-rules): the design has no such notice yet.
 */
export function LoadNotice({ onRetry }: LoadNoticeProps) {
  return (
    <div
      role="alert"
      className="col-span-full flex flex-wrap items-center justify-between gap-3 rounded-xl border border-subtle bg-white px-5 py-3 shadow-xs"
    >
      <p className="text-sm text-ink-700">Some content couldn&apos;t load right now.</p>
      <Button variant="secondary" size="sm" iconLeft={RotateCw} onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
