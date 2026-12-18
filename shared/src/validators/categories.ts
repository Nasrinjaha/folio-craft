// Category input: the public list query and the admin create / rename routes
// (docs/api.md#categories). Names are unique per section, ignoring case.
import { z } from 'zod';

export const sectionSchema = z.enum(['BLOG', 'JOURNAL'], {
  error: 'Section must be BLOG or JOURNAL',
});

export const listCategoriesQuerySchema = z.object({
  section: sectionSchema.optional(),
});

export type ListCategoriesQuery = z.infer<typeof listCategoriesQuerySchema>;

export const CATEGORY_NAME_MAX = 40;

/** Trimmed, with runs of spaces collapsed, 1–40 characters. */
export const categoryNameSchema = z
  .string({ error: 'Name is required' })
  .transform((value) => value.trim().replace(/\s+/g, ' '))
  .pipe(
    z
      .string()
      .min(1, 'Name is required')
      .max(CATEGORY_NAME_MAX, `Name must be at most ${CATEGORY_NAME_MAX} characters`),
  );

export const createCategoryBodySchema = z.object({
  name: categoryNameSchema,
  section: sectionSchema,
});

export type CreateCategoryInput = z.infer<typeof createCategoryBodySchema>;

// Rename only: the section is part of the composite foreign key from post, so it never changes.
export const updateCategoryBodySchema = z.strictObject(
  { name: categoryNameSchema },
  {
    error: (issue) =>
      issue.code === 'unrecognized_keys' && issue.keys.includes('section')
        ? "Section can't be changed"
        : undefined,
  },
);

export type UpdateCategoryInput = z.infer<typeof updateCategoryBodySchema>;

export const categoryIdParamsSchema = z.object({
  id: z.coerce
    .number({ error: 'Id must be a number' })
    .int('Id must be a whole number')
    .positive('Id must be positive'),
});

export type CategoryIdParams = z.infer<typeof categoryIdParamsSchema>;
