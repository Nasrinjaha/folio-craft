// Query and params for the public post routes (see docs/api.md#public-routes).
import { z } from 'zod';

export const postTypeSchema = z.enum(['BLOG', 'JOURNAL'], {
  error: 'Type must be BLOG or JOURNAL',
});

export const listPostsQuerySchema = z.object({
  type: postTypeSchema.optional(),
  category: z
    .string()
    .trim()
    .min(1, 'Category must not be empty')
    .max(60, 'Category is too long')
    .optional(),
  featured: z
    .stringbool({ truthy: ['true'], falsy: ['false'], error: 'Featured must be true or false' })
    .optional(),
  page: z.coerce
    .number({ error: 'Page must be a number' })
    .int('Page must be a whole number')
    .min(1, 'Page must be 1 or more')
    .default(1),
  limit: z.coerce
    .number({ error: 'Limit must be a number' })
    .int('Limit must be a whole number')
    .min(1, 'Limit must be between 1 and 50')
    .max(50, 'Limit must be between 1 and 50')
    .default(12),
});

export type ListPostsQuery = z.infer<typeof listPostsQuerySchema>;

export const postSlugParamsSchema = z.object({
  slug: z
    .string()
    .max(200, 'Slug is too long')
    .regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers and dashes'),
});

export type PostSlugParams = z.infer<typeof postSlugParamsSchema>;
