import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

export interface IconProps {
  /** A Lucide icon component, e.g. `ArrowRight` from `lucide-react`. */
  icon: LucideIcon;
  /** Width and height in px. */
  size?: number;
  strokeWidth?: number;
  color?: string;
  className?: string;
}

/**
 * A decorative Lucide icon: always `aria-hidden`, so the parent provides the label.
 * Deviation from docs/ui.md: takes the icon component instead of a name string, so only the
 * icons in use are bundled.
 */
export function Icon({
  icon: LucideComponent,
  size = 20,
  strokeWidth = 1.75,
  color = 'currentColor',
  className,
}: IconProps) {
  return (
    <LucideComponent
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      strokeWidth={strokeWidth}
      color={color}
      // Inline size wins over primitives' `[&_svg]:size-4` rules.
      style={{ width: size, height: size }}
      className={cn('shrink-0', className)}
    />
  );
}
