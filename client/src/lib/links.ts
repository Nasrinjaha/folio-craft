// Turns stored URLs and handles into safe hrefs (docs/security.md#escaping-user-generated-content).
import type { SocialLinkItem } from '@my-portfolio/shared';

const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

/** The URL if it parses and uses http, https or mailto; otherwise null (e.g. `javascript:`). */
export function safeExternalUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return SAFE_PROTOCOLS.has(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function isWebUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

export interface SocialLinkView {
  label: string;
  /** null when the link has no safe target (an @handle with no URL). */
  href: string | null;
  platform: string;
}

/** Label and href for a SocialLink (platform `github | linkedin | mail | at-sign`). */
export function socialLinkView(link: SocialLinkItem): SocialLinkView {
  const value = link.handleOrUrl.trim();
  const handle = value.replace(/^@/, '');

  switch (link.platform) {
    case 'github':
      return {
        platform: link.platform,
        label: 'GitHub',
        href: isWebUrl(value)
          ? safeExternalUrl(value)
          : safeExternalUrl(`https://github.com/${encodeURIComponent(handle)}`),
      };
    case 'linkedin':
      return {
        platform: link.platform,
        label: 'LinkedIn',
        href: isWebUrl(value)
          ? safeExternalUrl(value)
          : safeExternalUrl(`https://www.linkedin.com/in/${encodeURIComponent(handle)}`),
      };
    case 'mail':
      return {
        platform: link.platform,
        label: 'Email',
        href: safeExternalUrl(value.startsWith('mailto:') ? value : `mailto:${value}`),
      };
    default:
      return {
        platform: link.platform,
        label: isWebUrl(value) ? value.replace(/^https?:\/\//i, '') : `@${handle}`,
        href: isWebUrl(value) ? safeExternalUrl(value) : null,
      };
  }
}
