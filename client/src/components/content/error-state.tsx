import { RotateCw } from 'lucide-react';

import { Button } from '@/components/core/button';
import { cn } from '@/lib/utils';

export interface ErrorStateProps {
  /** Short, friendly heading, e.g. "Couldn't load the journal". */
  title: string;
  /** One line of help text. */
  message?: string;
  onRetry?: () => void;
  /** `page` is the large version used when the whole page can't load. */
  size?: 'section' | 'page';
}

/**
 * A friendly load-failure message with a retry button.
 * Provisional styling (docs/ui.md#shared-state-rules): the design has no error state yet.
 */
export function ErrorState({ title, message, onRetry, size = 'section' }: ErrorStateProps) {
  const page = size === 'page';
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-start gap-4 rounded-xl border border-subtle bg-white shadow-sm',
        page ? 'p-10' : 'p-8',
      )}
    >
      <div className="flex flex-col gap-2">
        <h2
          className={cn('font-bold tracking-snug text-ink-900', page ? 'text-h3' : 'text-[19px]')}
        >
          {title}
        </h2>
        {message ? <p className="max-w-[560px] text-sm text-ink-500">{message}</p> : null}
      </div>
      {onRetry ? (
        <Button variant="secondary" size="sm" iconLeft={RotateCw} onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
