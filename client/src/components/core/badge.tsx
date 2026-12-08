import { cva } from 'class-variance-authority';
import type { ReactNode } from 'react';

import { Badge as BadgePrimitive } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type BadgeTone = 'sky' | 'blue' | 'steel' | 'ink' | 'glass' | 'outline';
export type BadgeSize = 'sm' | 'md';

const badgeVariants = cva(
  'inline-flex w-fit items-center rounded-full border border-transparent py-0 font-semibold whitespace-nowrap',
  {
    variants: {
      tone: {
        sky: 'bg-lavender-100 text-accent-800',
        blue: 'bg-primary-100 text-primary-700',
        steel: 'bg-accent-100 text-accent-800',
        ink: 'bg-accent-900 text-white',
        glass: 'bg-white/85 text-ink-900 backdrop-blur-[8px]',
        outline: 'border-default bg-white text-ink-700',
      },
      size: {
        sm: 'h-6 px-2 text-[12px]',
        md: 'h-7 px-3 text-[13px]',
      },
    },
    defaultVariants: { tone: 'sky', size: 'md' },
  },
);

export interface BadgeProps {
  tone?: BadgeTone;
  size?: BadgeSize;
  children: ReactNode;
}

/** A non-interactive label. Status is always written out, never shown by colour alone. */
export function Badge({ tone = 'sky', size = 'md', children }: BadgeProps) {
  return <BadgePrimitive className={cn(badgeVariants({ tone, size }))}>{children}</BadgePrimitive>;
}
