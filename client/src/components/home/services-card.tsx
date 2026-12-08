import type { ServiceItem } from '@my-portfolio/shared';

import { BentoCard } from '@/components/content/bento-card';

import { TileGrid } from './tile-grid';

export interface ServicesCardProps {
  services: ServiceItem[];
}

export function ServicesCard({ services }: ServicesCardProps) {
  return (
    <BentoCard title="Services">
      <TileGrid items={services} />
    </BentoCard>
  );
}
