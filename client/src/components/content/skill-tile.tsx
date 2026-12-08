import { cva } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';

import { Icon } from '@/components/core/icon';

/** Matches the Skill `tone` stored in the database, lower-cased, plus `white`. */
export type SkillTileTone = 'sky' | 'blue' | 'steel' | 'white';

const boxVariants = cva(
  'flex size-14 items-center justify-center rounded-md text-accent-800 transition duration-fast ease-out-soft group-hover/tile:-translate-y-0.5 group-hover/tile:shadow-sm',
  {
    variants: {
      tone: {
        sky: 'bg-lavender-100',
        blue: 'bg-primary-100',
        steel: 'bg-accent-100',
        white: 'border border-subtle bg-white',
      },
    },
  },
);

export interface SkillTileProps {
  icon: LucideIcon;
  label: string;
  tone?: SkillTileTone;
}

/** Display-only: no link and no focus state. */
export function SkillTile({ icon, label, tone = 'sky' }: SkillTileProps) {
  return (
    <div className="group/tile flex w-20 flex-col items-center gap-2">
      <span className={boxVariants({ tone })}>
        <Icon icon={icon} size={24} />
      </span>
      <span className="text-center text-[13px] font-medium text-ink-700">{label}</span>
    </div>
  );
}
