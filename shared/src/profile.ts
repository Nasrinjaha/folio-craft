// Public profile returned by GET /api/v1/profile (see docs/api.md#public-routes).
// Only public fields: no login data, owner ids, ordering columns, timestamps or Cloudinary internals.

export type Tone = 'BLUE' | 'SKY' | 'STEEL';

export interface MediaImage {
  secureUrl: string;
  width: number;
  height: number;
  altText: string;
}

export interface SocialLinkItem {
  id: number;
  platform: string;
  handleOrUrl: string;
}

export interface ProfileFactItem {
  id: number;
  icon: string;
  label: string;
  value: string;
}

export interface StoryParagraphItem {
  id: number;
  content: string;
}

export interface SkillItem {
  id: number;
  name: string;
  icon: string;
  tone: Tone;
}

export interface ProjectItem {
  id: number;
  name: string;
  projectType: string;
  color: string;
  url: string | null;
  image: MediaImage | null;
}

export interface ExperienceItem {
  id: number;
  role: string;
  organization: string;
  startYear: number;
  endYear: number | null;
  description: string | null;
  isCurrent: boolean;
}

export interface ServiceItem {
  id: number;
  label: string;
  icon: string;
  tone: Tone;
}

export interface PublicProfile {
  name: string;
  initials: string;
  role: string;
  tagline: string;
  intro: string;
  quote: string | null;
  email: string;
  latestTrip: string | null;
  resumeUrl: string | null;
  photo: MediaImage | null;
  socialLinks: SocialLinkItem[];
  facts: ProfileFactItem[];
  storyParagraphs: StoryParagraphItem[];
  skills: SkillItem[];
  projects: ProjectItem[];
  experiences: ExperienceItem[];
  services: ServiceItem[];
}
