import { cva } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';
import { useId } from 'react';
import type { ReactNode } from 'react';

import { Icon } from '@/components/core/icon';

export type BentoTone = 'white' | 'sky' | 'blue' | 'steel' | 'wash' | 'ink';
/** Inner padding in px. */
export type BentoPadding = 16 | 24 | 32 | 40;

const cardVariants = cva('flex flex-col gap-6 overflow-hidden rounded-xl', {
  variants: {
    tone: {
      white: 'border border-subtle bg-white text-ink-900 shadow-sm',
      sky: 'bg-lavender-100 text-ink-900',
      blue: 'bg-primary-100 text-ink-900',
      steel: 'bg-accent-100 text-ink-900',
      wash: 'bg-ink-50 text-ink-900',
      ink: 'bg-accent-900 text-white',
    },
    padding: {
      16: 'p-4',
      24: 'p-6',
      32: 'p-8',
      40: 'p-10',
    },
    interactive: {
      true: 'transition duration-base ease-out-soft hover:-translate-y-1 hover:shadow-md',
      false: '',
    },
  },
});

const chipVariants = cva('flex size-10 shrink-0 items-center justify-center rounded-md', {
  variants: {
    tone: {
      white: 'bg-lavender-100 text-accent-600',
      sky: 'bg-white text-accent-600',
      blue: 'bg-white text-accent-600',
      steel: 'bg-white text-accent-600',
      wash: 'bg-white text-accent-600',
      ink: 'bg-white/10 text-lavender-300',
    },
  },
});

export interface BentoCardProps {
  title?: string;
  tone?: BentoTone;
  /** Shown in a chip at the top right, unless `action` is given. */
  icon?: LucideIcon;
  /** Replaces the icon chip, e.g. a link or IconButton. */
  action?: ReactNode;
  padding?: BentoPadding;
  /** Lifts on hover. Put a real link inside for the click target. */
  interactive?: boolean;
  children?: ReactNode;
}

export function BentoCard({
  title,
  tone = 'white',
  icon,
  action,
  padding = 32,
  interactive = false,
  children,
}: BentoCardProps) {
  const titleId = useId();
  const hasHeader = Boolean(title || action || icon);
  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      className={cardVariants({ tone, padding, interactive })}
    >
      {hasHeader ? (
        <div className="flex items-start justify-between gap-4">
          {title ? (
            <h3 id={titleId} className="text-[22px] font-bold tracking-snug">
              {title}
            </h3>
          ) : (
            <span />
          )}
          {action ??
            (icon ? (
              <span className={chipVariants({ tone })}>
                <Icon icon={icon} size={20} />
              </span>
            ) : null)}
        </div>
      ) : null}
      {children}
    </section>
  );
}
