// Labels and colours for profile values, shared by the profile list rows and the pickers.
import type { SocialPlatform, Tone } from '@my-portfolio/shared';

export const TONE_LABEL: Record<Tone, string> = { BLUE: 'Blue', SKY: 'Sky', STEEL: 'Steel' };

/** The chip colours SkillTile uses for each tone (components/content/skill-tile.tsx). */
export const TONE_SWATCH: Record<Tone, string> = {
  BLUE: 'bg-primary-100',
  SKY: 'bg-lavender-100',
  STEEL: 'bg-accent-100',
};

export const PLATFORM_LABEL: Record<SocialPlatform, string> = {
  github: 'GitHub',
  linkedin: 'LinkedIn',
  mail: 'Mail',
  'at-sign': '@',
};
