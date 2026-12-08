import { cva } from 'class-variance-authority';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export type SectionTitleSize = 'hero' | 'display' | 'h1' | 'h2' | 'h3';

const headingVariants = cva('font-bold tracking-tight', {
  variants: {
    size: {
      hero: 'text-hero leading-none',
      display: 'text-display leading-[1.1]',
      h1: 'text-h1 leading-[1.1]',
      h2: 'text-h2 leading-[1.1]',
      h3: 'text-h3 leading-[1.1]',
    },
    inverse: {
      true: 'text-white',
      false: 'text-ink-900',
    },
  },
});

export interface SectionTitleProps {
  eyebrow?: string;
  /** Heading text before the accent phrase. */
  before?: string;
  /** The one accent phrase in the heading. */
  accent?: string;
  /** Heading text after the accent phrase. */
  after?: string;
  description?: ReactNode;
  as?: 'h1' | 'h2' | 'h3';
  size?: SectionTitleSize;
  inverse?: boolean;
  align?: 'left' | 'center';
}

export function SectionTitle({
  eyebrow,
  before,
  accent,
  after,
  description,
  as: Heading = 'h2',
  size = 'h1',
  inverse = false,
  align = 'left',
}: SectionTitleProps) {
  const centered = align === 'center';
  return (
    <div
      className={cn('flex flex-col gap-4', centered ? 'items-center text-center' : 'items-start')}
    >
      {eyebrow ? (
        <span
          className={cn(
            'inline-flex h-8 w-fit items-center gap-2 rounded-full px-3 text-[13px] font-semibold',
            inverse ? 'bg-white/10 text-lavender-300' : 'bg-lavender-100 text-accent-800',
          )}
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-primary-400" />
          {eyebrow}
        </span>
      ) : null}

      <Heading className={headingVariants({ size, inverse })}>
        {before}
        {before && accent ? ' ' : null}
        {accent ? (
          <span
            className={cn(
              'box-decoration-clone',
              inverse ? 'text-lavender-300' : 'accent-band text-accent-600',
            )}
          >
            {accent}
          </span>
        ) : null}
        {after && (before || accent) ? ' ' : null}
        {after}
      </Heading>

      {description ? (
        <p
          className={cn(
            'max-w-[560px] text-[17px] leading-[1.6]',
            centered ? 'mx-auto' : null,
            inverse ? 'text-white/82' : 'text-muted-foreground',
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
