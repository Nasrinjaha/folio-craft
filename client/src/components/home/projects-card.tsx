import { ArrowUpRight } from 'lucide-react';

import type { ProjectItem } from '@my-portfolio/shared';

import { Icon } from '@/components/core/icon';
import { BentoCard } from '@/components/content/bento-card';
import { EmptyNote } from '@/components/content/empty-note';
import { focusRing } from '@/lib/focus';
import { safeExternalUrl } from '@/lib/links';
import { cn } from '@/lib/utils';

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export interface ProjectsCardProps {
  projects: ProjectItem[];
}

/** Provisional layout: the design has no project tile spec (docs/ui.md#pages). */
export function ProjectsCard({ projects }: ProjectsCardProps) {
  return (
    <BentoCard title="Projects">
      {projects.length === 0 ? (
        <EmptyNote />
      ) : (
        <ul className="flex flex-col gap-3">
          {projects.map((project) => {
            const url = project.url ? safeExternalUrl(project.url) : null;
            const webUrl = url && /^https?:/.test(url) ? url : null;
            const swatch = HEX_COLOR.test(project.color) ? project.color : null;
            return (
              <li key={project.id} className="flex items-center gap-4">
                <div className="size-12 shrink-0 overflow-hidden rounded-md">
                  {project.image ? (
                    <img
                      src={project.image.secureUrl}
                      alt={project.image.altText}
                      width={project.image.width}
                      height={project.image.height}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      data-testid="project-swatch"
                      className={cn('size-full', swatch ? null : 'bg-lavender-200')}
                      // The owner picks this colour in the admin; only a valid hex value is used.
                      style={swatch ? { backgroundColor: swatch } : undefined}
                    />
                  )}
                </div>
                <div className="flex min-w-0 flex-col">
                  {webUrl ? (
                    <a
                      href={webUrl}
                      rel="noopener noreferrer"
                      className={cn(
                        'inline-flex items-center gap-1 rounded-sm text-[15px] font-semibold text-ink-900 hover:text-accent-800',
                        focusRing,
                      )}
                    >
                      {project.name}
                      <Icon icon={ArrowUpRight} size={14} />
                    </a>
                  ) : (
                    <span className="text-[15px] font-semibold text-ink-900">{project.name}</span>
                  )}
                  <span className="text-[13px] text-ink-500">{project.projectType}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </BentoCard>
  );
}
