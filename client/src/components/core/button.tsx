import { cva } from 'class-variance-authority';
import { ArrowRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { Link } from 'react-router';

import { Button as ButtonPrimitive } from '@/components/ui/button';
import { focusRing, focusRingInverse } from '@/lib/focus';
import { cn } from '@/lib/utils';

import { Icon } from './icon';

export type ButtonVariant = 'primary' | 'dark' | 'soft' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

const buttonVariants = cva(
  [
    'group/cbtn inline-flex items-center justify-center gap-2 rounded-md border font-semibold tracking-[-0.005em] whitespace-nowrap',
    'transition duration-fast ease-out-soft hover:-translate-y-px active:scale-[.98]',
    'disabled:cursor-not-allowed disabled:opacity-45',
  ],
  {
    variants: {
      surface: {
        light: focusRing,
        // On dark backgrounds the outline is lavender-300 (docs/ui.md#focus).
        dark: focusRingInverse,
      },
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
    defaultVariants: { variant: 'primary', size: 'md', fullWidth: false, surface: 'light' },
  },
);

const ICON_SIZE: Record<ButtonSize, number> = { sm: 17, md: 18, lg: 19 };

export interface ButtonProps extends Omit<ComponentProps<'button'>, 'className' | 'style'> {
  /**
   * Renders a link styled as this button: a router `<Link>` for paths ("/blog"), an `<a>` for
   * http(s) and mailto URLs. Pass only safe URLs (see lib/links.ts).
   */
  href?: string;
  /** `dark` switches to the lavender focus outline, for buttons on dark surfaces. */
  surface?: 'light' | 'dark';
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
  surface = 'light',
  href,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  const iconSize = ICON_SIZE[size];
  const className = cn(buttonVariants({ variant, size, fullWidth, surface }));
  const content: ReactNode = (
    <>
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
    </>
  );

  // Links stay links (not role="button"), so they render outside the button primitive.
  if (href !== undefined) {
    return href.startsWith('/') ? (
      <Link to={href} className={className}>
        {content}
      </Link>
    ) : (
      <a href={href} rel="noopener noreferrer" className={className}>
        {content}
      </a>
    );
  }

  return (
    <ButtonPrimitive type={type} className={className} {...props}>
      {content}
    </ButtonPrimitive>
  );
}
