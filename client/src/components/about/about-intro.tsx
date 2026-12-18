import { FileText, MapPin } from 'lucide-react';

import type { PublicProfile } from '@my-portfolio/shared';

import { GRADIENT_FILLS } from '@/components/blog/fallback-fills';
import { Badge } from '@/components/core/badge';
import { Button } from '@/components/core/button';
import { Icon } from '@/components/core/icon';
import { SectionTitle } from '@/components/content/section-title';
import { iconFor } from '@/lib/icon-registry';
import { safeExternalUrl } from '@/lib/links';
import { cn } from '@/lib/utils';

export interface AboutIntroProps {
  profile: Pick<
    PublicProfile,
    'name' | 'initials' | 'intro' | 'facts' | 'photo' | 'latestTrip' | 'resumeUrl'
  >;
  /** Scrolls to the journal section. */
  onReadJournal: () => void;
}

/** Only an http(s) résumé link is shown (docs/security.md#escaping-user-generated-content). */
function resumeHref(value: string | null): string | null {
  const url = safeExternalUrl(value);
  return url && /^https?:/.test(url) ? url : null;
}

/**
 * The About intro: greeting, intro text, fact pills and actions beside the owner's photo.
 * Provisional (docs/ui.md#pages): fact pill chips, the photo placeholder and the trip badge.
 */
export function AboutIntro({ profile, onReadJournal }: AboutIntroProps) {
  const resume = resumeHref(profile.resumeUrl);

  return (
    <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,400px),1fr))] items-center gap-12">
      <div className="flex flex-col gap-6">
        <SectionTitle as="h1" size="display" before="Hi, I'm" accent={profile.name} after="." />
        {profile.intro ? (
          <p className="max-w-[560px] text-[17px] leading-[1.6] text-ink-700">{profile.intro}</p>
        ) : null}

        {profile.facts.length > 0 ? (
          <ul aria-label="Quick facts" className="flex flex-wrap gap-2">
            {profile.facts.map((fact) => (
              <li
                key={fact.id}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-default bg-white px-4 text-sm text-ink-700"
              >
                <Icon icon={iconFor(fact.icon)} size={16} className="text-accent-600" />
                <span className="text-ink-500">{fact.label}</span>
                <span className="font-semibold text-ink-900">{fact.value}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <Button arrow onClick={onReadJournal}>
            Read my journal
          </Button>
          {resume ? (
            <Button href={resume} variant="secondary" iconLeft={FileText}>
              Résumé
            </Button>
          ) : null}
        </div>
      </div>

      <div className="relative aspect-[4/5] w-full max-w-[460px] justify-self-center overflow-hidden rounded-2xl shadow-md">
        {profile.photo ? (
          <img
            src={profile.photo.secureUrl}
            alt={profile.photo.altText}
            width={profile.photo.width}
            height={profile.photo.height}
            className="size-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className={cn(
              'flex size-full items-center justify-center text-[clamp(64px,10vw,120px)] font-extrabold text-white/90',
              GRADIENT_FILLS[0],
            )}
          >
            {profile.initials}
          </div>
        )}
        {profile.latestTrip ? (
          <div className="absolute bottom-4 left-4">
            <Badge tone="glass">
              <Icon icon={MapPin} size={14} />
              Latest trip · {profile.latestTrip}
            </Badge>
          </div>
        ) : null}
      </div>
    </section>
  );
}
