// The owner's profile fields for the admin (docs/api.md#profile).
import type { AdminProfile, UpdateProfileInput } from '@my-portfolio/shared';

import type { Prisma } from '../generated/prisma/client.js';
import { AppError, ValidationError } from '../lib/app-error.js';
import { prisma } from '../lib/prisma.js';
import { adminMediaRefSelect } from './media-select.js';

// An explicit allow-list: login fields (passwordHash, failedLoginCount, lockedUntil) are never
// selected, so they can't reach a response.
const adminProfileSelect = {
  id: true,
  name: true,
  initials: true,
  role: true,
  tagline: true,
  intro: true,
  quote: true,
  email: true,
  latestTrip: true,
  resumeUrl: true,
  photo: { select: adminMediaRefSelect },
} satisfies Prisma.SiteOwnerSelect;

type ProfileRow = Prisma.SiteOwnerGetPayload<{ select: typeof adminProfileSelect }>;

function toAdminProfile(row: ProfileRow): AdminProfile {
  return { ...row, photo: row.photo ? { ...row.photo } : null };
}

export async function getAdminProfile(ownerId: number): Promise<AdminProfile> {
  const row = await prisma.siteOwner.findUnique({
    where: { id: ownerId },
    select: adminProfileSelect,
  });
  if (!row) throw new AppError(404, 'PROFILE_NOT_FOUND', 'Profile not found');
  return toAdminProfile(row);
}

export async function updateAdminProfile(
  ownerId: number,
  input: UpdateProfileInput,
): Promise<AdminProfile> {
  if (typeof input.photoMediaId === 'number') {
    const media = await prisma.media.findUnique({
      where: { id: input.photoMediaId },
      select: { id: true },
    });
    if (!media) {
      throw new ValidationError([
        { path: ['photoMediaId'], message: 'That image no longer exists' },
      ]);
    }
  }
  const row = await prisma.siteOwner.update({
    where: { id: ownerId },
    data: input,
    select: adminProfileSelect,
  });
  return toAdminProfile(row);
}
