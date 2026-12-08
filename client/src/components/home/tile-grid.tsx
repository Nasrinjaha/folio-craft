import type { SkillItem, ServiceItem, Tone } from '@my-portfolio/shared';

import { SkillTile } from '@/components/content/skill-tile';
import type { SkillTileTone } from '@/components/content/skill-tile';
import { iconFor } from '@/lib/icon-registry';

const TONE: Record<Tone, SkillTileTone> = { SKY: 'sky', BLUE: 'blue', STEEL: 'steel' };

export interface TileGridProps {
  items: Array<Pick<SkillItem | ServiceItem, 'id' | 'icon' | 'tone'> & { label: string }>;
  /** Overrides the stored tone, e.g. `white` tiles on a tinted card. */
  tone?: SkillTileTone;
}

/** SkillTiles for skills and services: stored icon names and tones mapped to the design. */
export function TileGrid({ items, tone }: TileGridProps) {
  return (
    <ul className="flex flex-wrap gap-4">
      {items.map((item) => (
        <li key={item.id}>
          <SkillTile icon={iconFor(item.icon)} label={item.label} tone={tone ?? TONE[item.tone]} />
        </li>
      ))}
    </ul>
  );
}
