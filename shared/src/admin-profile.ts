// Admin profile shapes (docs/api.md#profile, #profile-lists). Never any login field: no
// passwordHash, failedLoginCount or lockedUntil.
import type { AdminMediaRef } from './admin-posts.js';
import type { Tone } from './profile.js';

export type SocialPlatform = 'linkedin' | 'github' | 'mail' | 'at-sign';

export interface AdminProfile {
  id: number;
  name: string;
  initials: string;
  role: string;
  tagline: string;
  intro: string;
  quote: string | null;
  email: string;
  latestTrip: string | null;
  resumeUrl: string | null;
  photo: AdminMediaRef | null;
}

export interface AdminSocialLink {
  id: number;
  platform: SocialPlatform;
  handleOrUrl: string;
}

export interface AdminProfileFact {
  id: number;
  icon: string;
  label: string;
  value: string;
}

export interface AdminStoryParagraph {
  id: number;
  content: string;
}

export interface AdminSkill {
  id: number;
  name: string;
  icon: string;
  tone: Tone;
}

export interface AdminProject {
  id: number;
  name: string;
  projectType: string;
  color: string;
  url: string | null;
  imageMediaId: number | null;
  image: AdminMediaRef | null;
}

export interface AdminExperience {
  id: number;
  role: string;
  organization: string;
  startYear: number;
  endYear: number | null;
  description: string | null;
  isCurrent: boolean;
}

export interface AdminService {
  id: number;
  label: string;
  icon: string;
  tone: Tone;
}

/** Each profile list's URL name (`/api/v1/admin/<name>`) and its item type. */
export interface ProfileListItems {
  'social-links': AdminSocialLink;
  facts: AdminProfileFact;
  'story-paragraphs': AdminStoryParagraph;
  skills: AdminSkill;
  projects: AdminProject;
  experiences: AdminExperience;
  services: AdminService;
}

export type ProfileListName = keyof ProfileListItems;
