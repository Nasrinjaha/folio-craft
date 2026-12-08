// Query for GET /api/v1/categories.
import { z } from 'zod';

export const listCategoriesQuerySchema = z.object({
  section: z.enum(['BLOG', 'JOURNAL'], { error: 'Section must be BLOG or JOURNAL' }).optional(),
});

export type ListCategoriesQuery = z.infer<typeof listCategoriesQuerySchema>;
