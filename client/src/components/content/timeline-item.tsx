import { cn } from '@/lib/utils';

export interface TimelineItemProps {
  role: string;
  org: string;
  /** Display text, e.g. "2022 — Present". */
  dates: string;
  description?: string;
  current?: boolean;
  /** Hides the connector line below the node. */
  last?: boolean;
}

/** One entry of an experience timeline. Render inside an `<ol>`. */
export function TimelineItem({
  role,
  org,
  dates,
  description,
  current = false,
  last = false,
}: TimelineItemProps) {
  return (
    <li className="grid grid-cols-[16px_1fr] gap-x-4">
      <div aria-hidden="true" className="flex flex-col items-center pt-1.5">
        <span
          className={cn(
            'size-3 shrink-0 rounded-full border-2 border-primary-400',
            current ? 'bg-primary-400 ring-4 ring-primary-100' : 'bg-white',
          )}
        />
        {last ? null : <span className="mt-1 w-0.5 flex-1 bg-ink-100" />}
      </div>
      <div className={cn('flex flex-col gap-1', last ? 'pb-0' : 'pb-6')}>
        <h3 className="text-base font-bold text-ink-900">
          {role}
          {current ? (
            <>
              {' '}
              <span className="sr-only">(current role)</span>
            </>
          ) : null}
        </h3>
        <p className="text-sm text-ink-500">
          <span className="font-semibold text-ink-700">{org}</span>
          <span aria-hidden="true"> · </span>
          <span className="sr-only">, </span>
          <span className="font-mono text-[13px]">{dates}</span>
        </p>
        {description ? <p className="text-sm leading-[1.6] text-ink-500">{description}</p> : null}
      </div>
    </li>
  );
}
