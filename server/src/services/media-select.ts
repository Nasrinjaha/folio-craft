// The public view of a Media row, shared by every service that returns images.
import type { MediaImage } from '@my-portfolio/shared';

import type { Prisma } from '../generated/prisma/client.js';

export const mediaImageSelect = {
  secureUrl: true,
  width: true,
  height: true,
  altText: true,
} satisfies Prisma.MediaSelect;

type MediaRow = Prisma.MediaGetPayload<{ select: typeof mediaImageSelect }>;

export function toMediaImage(media: MediaRow | null): MediaImage | null {
  if (!media) return null;
  return {
    secureUrl: media.secureUrl,
    width: media.width,
    height: media.height,
    altText: media.altText,
  };
}

/** An image as the admin sees it: the public fields plus its id, for pickers and previews. */
export const adminMediaRefSelect = {
  id: true,
  ...mediaImageSelect,
} satisfies Prisma.MediaSelect;
