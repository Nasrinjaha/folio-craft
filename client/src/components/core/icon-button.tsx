import { cva } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

import { Button as ButtonPrimitive } from '@/components/ui/button';
import { focusRing } from '@/lib/focus';
import { cn } from '@/lib/utils';

import { Icon } from './icon';

export type IconButtonVariant = 'outline' | 'primary' | 'solid' | 'soft' | 'glass';
/** Square size in px. */
export type IconButtonSize = 32 | 40 | 48 | 56;

const iconButtonVariants = cva(
  [
    'inline-flex shrink-0 items-center justify-center rounded-md border p-0',
    'transition duration-fast ease-out-soft hover:-translate-y-px hover:shadow-sm active:scale-[.98]',
    'disabled:cursor-not-allowed disabled:opacity-45',
    focusRing,
  ],
  {
    variants: {
      variant: {
        outline:
          'border-default bg-white text-ink-900 hover:bg-ink-50 focus-visible:border-default',
        primary:
          'border-primary-400 bg-primary-400 text-white hover:bg-primary-500 focus-visible:border-primary-400',
        solid:
          'border-accent-800 bg-accent-800 text-white hover:bg-accent-900 focus-visible:border-accent-800',
        soft: 'border-lavender-100 bg-lavender-100 text-accent-800 hover:bg-lavender-200 focus-visible:border-lavender-100',
        glass:
          'border-white/90 bg-white/72 text-ink-900 backdrop-blur-glass hover:bg-white focus-visible:border-white/90',
      },
      size: {
        32: 'size-8',
        40: 'size-10',
        48: 'size-12',
        56: 'size-14',
      },
    },
    defaultVariants: { variant: 'outline', size: 40 },
  },
);

export interface IconButtonProps extends Omit<
  ComponentProps<'button'>,
  'className' | 'style' | 'children' | 'aria-label'
> {
  icon: LucideIcon;
  /** Required: becomes the button's `aria-label` and `title`. */
  label: string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
}

export function IconButton({
  icon,
  label,
  variant = 'outline',
  size = 40,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <ButtonPrimitive
      type={type}
      aria-label={label}
      title={label}
      className={cn(iconButtonVariants({ variant, size }))}
      {...props}
    >
      {/* The icon is 45% of the button. */}
      <Icon icon={icon} size={Math.round(size * 0.45)} />
    </ButtonPrimitive>
  );
}
