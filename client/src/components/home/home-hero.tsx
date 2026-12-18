import { AtSign, Briefcase, Code, Mail } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import type { PublicProfile } from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import { Icon } from '@/components/core/icon';
import { focusRing } from '@/lib/focus';
import { socialLinkView } from '@/lib/links';
import { cn } from '@/lib/utils';

const SOCIAL_ICONS: Record<string, LucideIcon> = {
  github: Code,
  linkedin: Briefcase,
  mail: Mail,
};

/** Shown when there's no profile (the API is down or the site isn't set up). */
const FALLBACK_TAGLINE = 'Writing, projects and photos.';

const pill =
  'inline-flex h-10 items-center gap-2 rounded-full border border-default bg-white/85 px-4 text-sm font-medium text-ink-700';

export interface HomeHeroProps {
  profile: Pick<PublicProfile, 'name' | 'initials' | 'role' | 'tagline' | 'socialLinks'>;
}

/** Full-width hero: the "Hi, I'm…" chip, the "portfolio." hero word, role, tagline, actions, socials. */
export function HomeHero({ profile }: HomeHeroProps) {
  const socials = profile.socialLinks.map((link) => ({ id: link.id, ...socialLinkView(link) }));

  return (
    <section className="relative isolate col-span-full overflow-hidden rounded-2xl bg-hero p-[clamp(24px,5vw,56px)]">
      {/* Soft lavender glow */}
      <div
        aria-hidden="true"
        className="absolute -top-1/3 -right-1/4 -z-10 size-[70%] rounded-full bg-lavender-300 opacity-60 blur-3xl"
      />

      <div className="flex flex-col gap-6">
        <h1 className="flex flex-col items-start gap-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/85 py-1 pr-4 pl-1 text-sm font-semibold text-ink-900 shadow-xs">
            {profile.initials ? (
              <span
                aria-hidden="true"
                className="flex size-8 items-center justify-center rounded-full bg-primary-400 text-[13px] font-extrabold text-white"
              >
                {profile.initials}
              </span>
            ) : (
              <span aria-hidden="true" className="size-2" />
            )}
            {profile.name ? <>Hi, I&apos;m {profile.name}</> : 'Hi there'}
          </span>
          <span className="sr-only"> — </span>
          <span className="text-hero leading-none font-bold tracking-tight text-ink-900 lowercase">
            portfolio<span className="text-primary-400">.</span>
          </span>
        </h1>

        <div className="flex max-w-[640px] flex-col gap-2">
          {profile.role ? (
            <p className="text-body-lg font-semibold text-ink-900">{profile.role}</p>
          ) : null}
          <p className="text-[17px] leading-[1.6] text-ink-700">
            {profile.tagline || FALLBACK_TAGLINE}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button href="/blog" arrow>
            Read the blog
          </Button>
          <Button href="/about" variant="secondary">
            About me
          </Button>
        </div>

        {socials.length > 0 ? (
          <ul aria-label="Social links" className="flex flex-wrap gap-2">
            {socials.map((social) => {
              const icon = SOCIAL_ICONS[social.platform] ?? AtSign;
              return (
                <li key={social.id}>
                  {social.href ? (
                    <a
                      href={social.href}
                      rel="noopener noreferrer"
                      className={cn(
                        pill,
                        'transition duration-fast ease-out-soft hover:border-ink-300 hover:bg-white',
                        focusRing,
                      )}
                    >
                      <Icon icon={icon} size={16} />
                      {social.label}
                    </a>
                  ) : (
                    <span className={pill}>
                      <Icon icon={icon} size={16} />
                      {social.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
