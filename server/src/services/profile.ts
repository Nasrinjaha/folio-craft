// Public profile: the owner's public fields and ordered profile lists.
import type { MediaImage, PublicProfile } from '@my-portfolio/shared';

import type { Prisma } from '../generated/prisma/client.js';
import { AppError } from '../lib/app-error.js';
import { prisma } from '../lib/prisma.js';

const mediaImageSelect = {
  secureUrl: true,
  width: true,
  height: true,
  altText: true,
} satisfies Prisma.MediaSelect;

// An explicit allow-list. Login fields (passwordHash, failedLoginCount, lockedUntil) and
// sessions are never named here, so they can't reach the response even if the schema grows.
const publicProfileSelect = {
  name: true,
  initials: true,
  role: true,
  tagline: true,
  intro: true,
  quote: true,
  email: true,
  latestTrip: true,
  resumeUrl: true,
  photo: { select: mediaImageSelect },
  socialLinks: {
    select: { id: true, platform: true, handleOrUrl: true },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  },
  profileFacts: {
    select: { id: true, icon: true, label: true, value: true },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  },
  storyParagraphs: {
    select: { id: true, content: true },
    orderBy: { position: 'asc' },
  },
  skills: {
    select: { id: true, name: true, icon: true, tone: true },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  },
  projects: {
    select: {
      id: true,
      name: true,
      projectType: true,
      color: true,
      url: true,
      image: { select: mediaImageSelect },
    },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  },
  experiences: {
    select: {
      id: true,
      role: true,
      organization: true,
      startYear: true,
      endYear: true,
      description: true,
      isCurrent: true,
    },
    // Current role first, then the most recent start year.
    orderBy: [{ isCurrent: 'desc' }, { startYear: 'desc' }, { id: 'asc' }],
  },
  services: {
    select: { id: true, label: true, icon: true, tone: true },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.SiteOwnerSelect;

type ProfileRow = Prisma.SiteOwnerGetPayload<{ select: typeof publicProfileSelect }>;
type MediaRow = Prisma.MediaGetPayload<{ select: typeof mediaImageSelect }>;

function toMediaImage(media: MediaRow | null): MediaImage | null {
  if (!media) return null;
  return {
    secureUrl: media.secureUrl,
    width: media.width,
    height: media.height,
    altText: media.altText,
  };
}

// Builds the response field by field, so a new column can't appear without a code change.
function toPublicProfile(row: ProfileRow): PublicProfile {
  return {
    name: row.name,
    initials: row.initials,
    role: row.role,
    tagline: row.tagline,
    intro: row.intro,
    quote: row.quote,
    email: row.email,
    latestTrip: row.latestTrip,
    resumeUrl: row.resumeUrl,
    photo: toMediaImage(row.photo),
    socialLinks: row.socialLinks,
    facts: row.profileFacts,
    storyParagraphs: row.storyParagraphs,
    skills: row.skills,
    projects: row.projects.map((project) => ({
      id: project.id,
      name: project.name,
      projectType: project.projectType,
      color: project.color,
      url: project.url,
      image: toMediaImage(project.image),
    })),
    experiences: row.experiences,
    services: row.services,
  };
}

export async function getPublicProfile(): Promise<PublicProfile> {
  // The site has one owner; ordering by id makes the pick deterministic.
  const row = await prisma.siteOwner.findFirst({
    orderBy: { id: 'asc' },
    select: publicProfileSelect,
  });

  if (!row) {
    throw new AppError(404, 'PROFILE_NOT_FOUND', 'Profile not found');
  }

  return toPublicProfile(row);
}
