import type { ServiceItem } from '@my-portfolio/shared';

import { BentoCard } from '@/components/content/bento-card';
import { EmptyNote } from '@/components/content/empty-note';

import { TileGrid } from './tile-grid';

export interface ServicesCardProps {
  services: ServiceItem[];
}

export function ServicesCard({ services }: ServicesCardProps) {
  return (
    <BentoCard title="Services">
      {services.length > 0 ? <TileGrid items={services} /> : <EmptyNote />}
    </BentoCard>
  );
}
