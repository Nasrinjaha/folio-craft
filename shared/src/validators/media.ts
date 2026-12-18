// Admin media library input (docs/api.md#media, docs/database.md#image-uploads-cloudinary).
import { z } from 'zod';

/** File formats Cloudinary may store for us; matches the media_format_allowed CHECK. */
export const MEDIA_ALLOWED_FORMATS = ['jpg', 'png', 'webp', 'avif'] as const;
export type MediaFormat = (typeof MEDIA_ALLOWED_FORMATS)[number];

/** Largest image accepted: 5 MB. */
export const MEDIA_MAX_BYTES = 5 * 1024 * 1024;

export const MEDIA_ALT_TEXT_MAX = 300;

const altTextSchema = z
  .string({ error: 'Alt text must be text' })
  .trim()
  .max(MEDIA_ALT_TEXT_MAX, `Alt text must be at most ${MEDIA_ALT_TEXT_MAX} characters`);

export const listMediaQuerySchema = z.object({
  page: z.coerce
    .number({ error: 'Page must be a number' })
    .int('Page must be a whole number')
    .min(1, 'Page must be 1 or more')
    .default(1),
  limit: z.coerce
    .number({ error: 'Limit must be a number' })
    .int('Limit must be a whole number')
    .min(1, 'Limit must be between 1 and 100')
    .max(100, 'Limit must be between 1 and 100')
    .default(24),
});

export type ListMediaQuery = z.infer<typeof listMediaQuerySchema>;

export const mediaIdParamsSchema = z.object({
  id: z.coerce
    .number({ error: 'Id must be a number' })
    .int('Id must be a whole number')
    .positive('Id must be positive'),
});

export type MediaIdParams = z.infer<typeof mediaIdParamsSchema>;

export const createMediaBodySchema = z.object({
  publicId: z
    .string({ error: 'Public id is required' })
    .trim()
    .min(1, 'Public id is required')
    .max(255, 'Public id must be at most 255 characters'),
  altText: altTextSchema.default(''),
});

export type CreateMediaInput = z.infer<typeof createMediaBodySchema>;

export const updateMediaBodySchema = z.object({
  altText: altTextSchema,
});

export type UpdateMediaInput = z.infer<typeof updateMediaBodySchema>;
