import type { PublicProfile } from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import { Icon } from '@/components/core/icon';
import { BentoCard } from '@/components/content/bento-card';
import { EmptyNote } from '@/components/content/empty-note';
import { iconFor } from '@/lib/icon-registry';

export interface AboutCardProps {
  profile: Pick<PublicProfile, 'intro' | 'facts'>;
}

export function AboutCard({ profile }: AboutCardProps) {
  return (
    <BentoCard
      title="About"
      action={
        <Button href="/about" variant="ghost" size="sm" arrow>
          More about me
        </Button>
      }
    >
      {profile.intro ? (
        <p className="text-[15px] leading-[1.6] text-ink-700">{profile.intro}</p>
      ) : profile.facts.length === 0 ? (
        <EmptyNote />
      ) : null}
      {profile.facts.length > 0 ? (
        <dl className="grid gap-3">
          {profile.facts.map((fact) => (
            <div key={fact.id} className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-lavender-100 text-accent-600">
                <Icon icon={iconFor(fact.icon)} size={18} />
              </span>
              <dt className="text-sm text-ink-500">{fact.label}</dt>
              <dd className="text-sm font-semibold text-ink-900">{fact.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </BentoCard>
  );
}
