// Body for POST /api/v1/subscribers (newsletter sign-up).
import { z } from 'zod';

export const subscribeBodySchema = z.object({
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .max(255, 'Email is too long')
    .pipe(z.email('Enter a valid email address')),
  source: z.enum(['BLOG', 'POST', 'ABOUT'], { error: 'Source must be BLOG, POST or ABOUT' }),
});

export type SubscribeInput = z.infer<typeof subscribeBodySchema>;
