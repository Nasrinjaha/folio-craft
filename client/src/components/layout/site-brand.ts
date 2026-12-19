// Shared by the public nav, footer and home hero (docs/ui.md#navigation).
import { AtSign, Briefcase, Code, Mail } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import type { PublicProfile } from '@my-portfolio/shared';

import { useProfile } from '@/hooks/queries';

export interface SiteLink {
  to: string;
  label: string;
}

export const SITE_LINKS: readonly SiteLink[] = [
  { to: '/', label: 'Home' },
  { to: '/blog', label: 'Blog' },
  { to: '/about', label: 'About me' },
];

/** Lucide 1.x has no brand icons, so platforms get generic ones. */
export const SOCIAL_ICONS: Record<string, LucideIcon> = {
  github: Code,
  linkedin: Briefcase,
  mail: Mail,
};
export const FALLBACK_SOCIAL_ICON: LucideIcon = AtSign;

export type SiteOwner = Pick<PublicProfile, 'name' | 'initials' | 'role' | 'socialLinks'>;

/**
 * The owner as the site chrome shows them. Same cached `['profile']` query as Home and About, so
 * no extra request. `owner` is null while loading or when there's no profile.
 */
export function useSiteOwner(): { owner: SiteOwner | null; isPending: boolean } {
  const profile = useProfile();
  return { owner: profile.data ?? null, isPending: profile.isPending };
}
