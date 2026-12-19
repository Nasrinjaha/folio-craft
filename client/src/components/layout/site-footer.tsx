// SiteFooter: under every public page (docs/ui.md#sitefooter).
import { Link } from 'react-router';

import { Icon } from '@/components/core/icon';
import { focusRing } from '@/lib/focus';
import { socialLinkView } from '@/lib/links';
import { cn } from '@/lib/utils';

import { FALLBACK_SOCIAL_ICON, SITE_LINKS, SOCIAL_ICONS, useSiteOwner } from './site-brand';

const YEAR = new Date().getFullYear();

/** IconButton's `glass` look, on a link (IconButton only renders a <button>). */
const glassIconLink = cn(
  'inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-white/90 bg-white/72 text-ink-900 backdrop-blur-glass',
  'transition duration-fast ease-out-soft hover:-translate-y-px hover:bg-white hover:shadow-sm',
  focusRing,
);

export function SiteFooter() {
  const { owner } = useSiteOwner();
  // Handles with no safe URL (e.g. a bare @name) aren't links, so they're left out here.
  const socials = (owner?.socialLinks ?? []).flatMap((link) => {
    const view = socialLinkView(link);
    return view.href ? [{ id: link.id, ...view, href: view.href }] : [];
  });

  return (
    <footer className="mt-[clamp(64px,8vw,96px)] flex flex-wrap items-center justify-between gap-8 rounded-2xl bg-dark p-[clamp(32px,4vw,48px)] text-sm text-white/75">
      <div className="flex items-center gap-4">
        {owner ? (
          <span
            aria-hidden="true"
            className="grid size-12 shrink-0 place-items-center rounded-md bg-primary-400 font-extrabold text-white"
          >
            {owner.initials}
          </span>
        ) : null}
        <div className="flex flex-col gap-1">
          {owner ? <span className="text-lg font-bold text-white">{owner.name}</span> : null}
          <span className="font-mono text-xs">© {YEAR} · Built with React &amp; Express</span>
        </div>
      </div>

      <nav aria-label="Footer">
        <ul className="flex flex-wrap gap-6">
          {SITE_LINKS.map((link) => (
            <li key={link.to}>
              <Link
                to={link.to}
                className={cn('rounded font-medium text-white hover:underline', focusRing)}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {socials.length > 0 ? (
        <ul aria-label="Social links" className="flex gap-2">
          {socials.map((social) => (
            <li key={social.id}>
              <a
                href={social.href}
                rel="noopener noreferrer"
                aria-label={social.label}
                title={social.label}
                className={glassIconLink}
              >
                <Icon icon={SOCIAL_ICONS[social.platform] ?? FALLBACK_SOCIAL_ICON} size={18} />
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </footer>
  );
}
