import type { ExperienceItem } from '@my-portfolio/shared';

import { BentoCard } from '@/components/content/bento-card';
import { EmptyNote } from '@/components/content/empty-note';
import { TimelineItem } from '@/components/content/timeline-item';
import { formatYears } from '@/lib/format';

export interface ExperienceCardProps {
  /** Already ordered by the API: current first, then newest start year. */
  experiences: ExperienceItem[];
}

export function ExperienceCard({ experiences }: ExperienceCardProps) {
  return (
    <BentoCard title="Experience">
      {experiences.length === 0 ? (
        <EmptyNote />
      ) : (
        <ol>
          {experiences.map((item, i) => (
            <TimelineItem
              key={item.id}
              role={item.role}
              org={item.organization}
              dates={formatYears(item.startYear, item.endYear, item.isCurrent)}
              description={item.description ?? undefined}
              current={item.isCurrent}
              last={i === experiences.length - 1}
            />
          ))}
        </ol>
      )}
    </BentoCard>
  );
}
