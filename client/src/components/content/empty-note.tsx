import type { ReactNode } from 'react';

/**
 * The muted line a Home card shows when it has no data, so the layout stays the same whether or not
 * the API answered. Provisional (docs/ui.md#shared-state-rules): the design has no empty state yet.
 */
export function EmptyNote({ children = 'Nothing to show yet.' }: { children?: ReactNode }) {
  return <p className="text-[15px] leading-[1.6] text-ink-500">{children}</p>;
}
