// Subscriber input: the public sign-up body, and the admin list, export and update routes
// (docs/api.md#subscribers).
import { z } from 'zod';

export const subscriberSourceSchema = z.enum(['BLOG', 'POST', 'ABOUT'], {
  error: 'Source must be BLOG, POST or ABOUT',
});

export const subscribeBodySchema = z.object({
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .max(255, 'Email is too long')
    .pipe(z.email('Enter a valid email address')),
  source: subscriberSourceSchema,
});

export type SubscribeInput = z.infer<typeof subscribeBodySchema>;

// ─── Admin ──────────────────────────────────────────────

/** Search and filters, shared by the list and the CSV export. */
export const subscriberFiltersSchema = z.object({
  q: z
    .string()
    .trim()
    .max(100, 'Search must be at most 100 characters')
    .optional()
    .transform((value) => (value ? value : undefined)),
  // Query strings are text: only "true" and "false" are accepted.
  active: z
    .enum(['true', 'false'], { error: 'Active must be true or false' })
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
  source: subscriberSourceSchema.optional(),
});

export type SubscriberFilters = z.infer<typeof subscriberFiltersSchema>;

export const SUBSCRIBERS_PAGE_SIZE = 25;

export const listSubscribersQuerySchema = subscriberFiltersSchema.extend({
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
    .default(SUBSCRIBERS_PAGE_SIZE),
});

export type ListSubscribersQuery = z.infer<typeof listSubscribersQuerySchema>;

export const exportSubscribersQuerySchema = subscriberFiltersSchema;

/** Deactivate or reactivate; nothing else about a subscriber can be changed. */
export const updateSubscriberBodySchema = z.strictObject({
  isActive: z.boolean({ error: 'isActive must be true or false' }),
});

export type UpdateSubscriberInput = z.infer<typeof updateSubscriberBodySchema>;

export const subscriberIdParamsSchema = z.object({
  id: z.coerce
    .number({ error: 'Id must be a number' })
    .int('Id must be a whole number')
    .positive('Id must be positive'),
});

export type SubscriberIdParams = z.infer<typeof subscriberIdParamsSchema>;
