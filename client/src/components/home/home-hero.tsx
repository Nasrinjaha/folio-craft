import type { PublicProfile } from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import { Icon } from '@/components/core/icon';
import { FALLBACK_SOCIAL_ICON, SOCIAL_ICONS } from '@/components/layout/site-brand';
import { focusRing } from '@/lib/focus';
import { cloudinarySrcSet, cloudinaryUrl } from '@/lib/images';
import { socialLinkView } from '@/lib/links';
import { cn } from '@/lib/utils';

/** Shown when there's no profile (the API is down or the site isn't set up). */
const FALLBACK_TAGLINE = 'Writing, projects and photos.';

const PHOTO_WIDTHS = [480, 720, 960, 1200] as const;

const pill =
  'inline-flex h-10 items-center gap-2 rounded-full border border-default bg-white/85 px-4 text-sm font-medium text-ink-700';

export interface HomeHeroProps {
  profile: Pick<PublicProfile, 'name' | 'initials' | 'role' | 'tagline' | 'socialLinks' | 'photo'>;
}

/**
 * Full-width hero: the "Hi, I'm…" chip, the "portfolio." hero word, role, tagline, actions, socials,
 * and the owner's photo on the right. The photo has no frame: it runs to the hero's edges and fades
 * into the background (left and bottom on wide screens, bottom on narrow ones, where it sits on top).
 */
export function HomeHero({ profile }: HomeHeroProps) {
  const socials = profile.socialLinks.map((link) => ({ id: link.id, ...socialLinkView(link) }));
  const photo = profile.photo;

  return (
    <section
      className={cn(
        'relative isolate col-span-full grid overflow-hidden rounded-2xl bg-hero p-(--hero-pad) [--hero-pad:clamp(24px,5vw,56px)]',
        photo && 'lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-8',
      )}
    >
      {/* Soft lavender glow */}
      <div
        aria-hidden="true"
        className="absolute -top-1/3 -right-1/4 -z-10 size-[70%] rounded-full bg-lavender-300 opacity-60 blur-3xl"
      />

      {photo ? (
        <div
          className={cn(
            // Narrow: a band across the top, bleeding to the hero's edges, fading out at the bottom.
            '-mx-(--hero-pad) -mt-(--hero-pad) mb-2 h-[clamp(280px,70vw,420px)] mask-b-from-55%',
            // Wide: the right column, full height, fading in from the left (and softly at the bottom).
            'lg:col-start-2 lg:row-start-1 lg:-my-(--hero-pad) lg:-mr-(--hero-pad) lg:ml-0 lg:h-auto lg:min-h-[480px] lg:mask-b-from-80% lg:mask-l-from-45%',
          )}
        >
          <img
            src={cloudinaryUrl(photo.secureUrl, 960)}
            srcSet={cloudinarySrcSet(photo.secureUrl, PHOTO_WIDTHS)}
            sizes="(min-width: 1024px) 560px, 100vw"
            alt={photo.altText}
            width={photo.width}
            height={photo.height}
            // Above the fold, so it can be the page's largest paint: load it straight away.
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="size-full object-cover object-[50%_25%]"
          />
        </div>
      ) : null}

      <div className="flex flex-col gap-6 lg:col-start-1 lg:row-start-1 lg:self-center">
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
          <span
            className={cn(
              'text-hero leading-none font-bold tracking-tight text-ink-900 lowercase',
              // Sharing the row with the photo, the word is capped so it fits its column.
              photo && 'lg:text-[clamp(64px,7.5vw,112px)]',
            )}
          >
            portfolio<span className="text-primary-400">.</span>
            {profile.name ? (
              // The owner's name, handwritten under the word and tucked up into it. Sized in em, so
              // it follows the hero word. The brand-blue gradient ties it to the full stop; a white
              // halo lifts it off the pastel background (drop-shadow, which works with clipped text).
              // Decorative: the chip above already says the name.
              <span
                aria-hidden="true"
                className="-mt-[0.3em] block w-fit origin-left -rotate-3 bg-linear-to-r from-primary-400 to-primary-700 bg-clip-text pr-[0.2em] pb-[0.1em] pl-[0.85em] font-script text-[0.4em] font-normal tracking-normal text-transparent normal-case drop-shadow-[0_2px_10px_rgb(255_255_255/0.9)]"
              >
                {profile.name}
              </span>
            ) : null}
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
              const icon = SOCIAL_ICONS[social.platform] ?? FALLBACK_SOCIAL_ICON;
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
