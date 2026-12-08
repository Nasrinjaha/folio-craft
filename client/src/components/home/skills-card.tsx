import type { SkillItem } from '@my-portfolio/shared';

import { BentoCard } from '@/components/content/bento-card';

import { TileGrid } from './tile-grid';

export interface SkillsCardProps {
  skills: SkillItem[];
}

/** The row's one tinted tile (sky), so the tiles inside are white. */
export function SkillsCard({ skills }: SkillsCardProps) {
  return (
    <BentoCard title="Skills" tone="sky">
      <TileGrid
        tone="white"
        items={skills.map((skill) => ({
          id: skill.id,
          icon: skill.icon,
          tone: skill.tone,
          label: skill.name,
        }))}
      />
    </BentoCard>
  );
}
