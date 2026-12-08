import { cva } from 'class-variance-authority';
import { ArrowRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

import { Button as ButtonPrimitive } from '@/components/ui/button';
import { focusRing } from '@/lib/focus';
import { cn } from '@/lib/utils';

import { Icon } from './icon';

export type ButtonVariant = 'primary' | 'dark' | 'soft' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

const buttonVariants = cva(
  [
    'group/cbtn inline-flex items-center justify-center gap-2 rounded-md border font-semibold tracking-[-0.005em] whitespace-nowrap',
    'transition duration-fast ease-out-soft hover:-translate-y-px active:scale-[.98]',
    'disabled:cursor-not-allowed disabled:opacity-45',
    focusRing,
  ],
  {
    variants: {
      variant: {
        primary:
          'border-primary-400 bg-primary-400 text-white hover:bg-primary-500 hover:shadow-primary focus-visible:border-primary-400',
        dark: 'border-accent-800 bg-accent-800 text-white hover:bg-accent-900 hover:shadow-md focus-visible:border-accent-800',
        soft: 'border-lavender-100 bg-lavender-100 text-accent-800 hover:bg-lavender-200 focus-visible:border-lavender-100',
        secondary:
          'border-default bg-white text-ink-900 hover:border-ink-300 hover:bg-ink-50 hover:shadow-sm focus-visible:border-default',
        ghost:
          'border-transparent bg-transparent text-ink-900 hover:bg-lavender-50 focus-visible:border-transparent',
      },
      size: {
        sm: 'h-10 px-4 text-[14px]',
        md: 'h-12 px-6 text-[15px]',
        lg: 'h-14 px-8 text-[16px]',
      },
      fullWidth: {
        true: 'flex w-full',
        false: '',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md', fullWidth: false },
  },
);

const ICON_SIZE: Record<ButtonSize, number> = { sm: 17, md: 18, lg: 19 };

export interface ButtonProps extends Omit<ComponentProps<'button'>, 'className' | 'style'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconLeft?: LucideIcon;
  iconRight?: LucideIcon;
  /** Adds a trailing arrow that moves 3px right on hover. */
  arrow?: boolean;
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  iconLeft,
  iconRight,
  arrow = false,
  fullWidth = false,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  const iconSize = ICON_SIZE[size];
  return (
    <ButtonPrimitive
      type={type}
      className={cn(buttonVariants({ variant, size, fullWidth }))}
      {...props}
    >
      {iconLeft ? <Icon icon={iconLeft} size={iconSize} /> : null}
      {children}
      {iconRight ? <Icon icon={iconRight} size={iconSize} /> : null}
      {arrow ? (
        <Icon
          icon={ArrowRight}
          size={iconSize}
          className="transition-transform duration-fast ease-out-soft group-hover/cbtn:translate-x-[3px]"
        />
      ) : null}
    </ButtonPrimitive>
  );
}
