// Admin post input (docs/api.md#posts, docs/database.md#posts). The API routes and the admin
// editor (react-hook-form + zodResolver) use these same schemas.
import { z } from 'zod';

import { sectionSchema } from './categories.js';
import { richParagraphSchema } from './rich-text.js';

export const SLUG_MAX = 120;

export const slugSchema = z
  .string({ error: 'Slug is required' })
  .trim()
  .min(1, 'Slug is required')
  .max(SLUG_MAX, `Slug must be at most ${SLUG_MAX} characters`)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single dashes');

/** A URL slug from a title: "Kyoto, Day 1!" → "kyoto-day-1". May be "" for non-Latin titles. */
export function slugify(title: string): string {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX)
    .replace(/-+$/, '');
}

export const postStatusSchema = z.enum(['DRAFT', 'PUBLISHED'], {
  error: 'Status must be DRAFT or PUBLISHED',
});

// ─── Blocks ─────────────────────────────────────────────

export const BLOCK_CONTENT_MAX = 10_000;
export const BLOCK_CAPTION_MAX = 300;
export const BLOCKS_MAX = 200;

const textContent = z
  .string({ error: 'Write something or remove this block' })
  .trim()
  .min(1, 'Write something or remove this block')
  .max(BLOCK_CONTENT_MAX, `A block can be at most ${BLOCK_CONTENT_MAX} characters`);

// Only IMAGE blocks point to an image (CHECK post_block_media_iff_image), and only paragraphs are
// formatted (CHECK post_block_rich_paragraph_only).
const noMedia = z.null({ error: 'Only image blocks can have an image' }).optional();
const noRich = z.null({ error: 'Only paragraphs can be formatted' }).optional();

function textBlock<T extends 'H2' | 'PRE' | 'QUOTE' | 'MD'>(blockType: T) {
  return z.object({
    blockType: z.literal(blockType),
    content: textContent,
    mediaId: noMedia,
    rich: noRich,
  });
}

/**
 * A paragraph sends `rich` (the editor always does); its plain text is derived on the server.
 * A plain `content` is still accepted for API clients that don't format.
 */
const paragraphBlock = z
  .object({
    blockType: z.literal('P'),
    rich: richParagraphSchema.optional(),
    content: z.string().optional(),
    mediaId: noMedia,
  })
  .superRefine((block, ctx) => {
    if (block.rich) return;
    const result = textContent.safeParse(block.content);
    if (!result.success) {
      ctx.addIssue({
        code: 'custom',
        path: ['content'],
        message: result.error.issues[0]?.message ?? 'Write something or remove this block',
      });
    }
  });

const imageBlock = z.object({
  blockType: z.literal('IMAGE'),
  mediaId: z
    .number({ error: 'Choose an image' })
    .int('Choose an image')
    .positive('Choose an image'),
  rich: noRich,
  // The optional caption; an empty one is stored as null.
  content: z
    .string()
    .trim()
    .max(BLOCK_CAPTION_MAX, `A caption can be at most ${BLOCK_CAPTION_MAX} characters`)
    .nullable()
    .optional()
    .transform((value) => (value ? value : null)),
});

export const blockInputSchema = z.discriminatedUnion(
  'blockType',
  [
    paragraphBlock,
    textBlock('H2'),
    textBlock('PRE'),
    textBlock('QUOTE'),
    textBlock('MD'),
    imageBlock,
  ],
  { error: 'Block type must be P, H2, PRE, QUOTE, MD or IMAGE' },
);

export type BlockInput = z.infer<typeof blockInputSchema>;

export const blocksSchema = z
  .array(blockInputSchema, { error: 'Blocks are required' })
  .min(1, 'A post needs at least one block')
  .max(BLOCKS_MAX, `A post can have at most ${BLOCKS_MAX} blocks`);

// ─── Post fields ────────────────────────────────────────

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .nullable()
    .transform((value) => (value ? value : null));

// No defaults here: in a PATCH, a missing field must stay missing (not become a default).
const postFields = {
  title: z
    .string({ error: 'Title is required' })
    .trim()
    .min(1, 'Title is required')
    .max(160, 'Title must be at most 160 characters'),
  slug: slugSchema,
  postType: sectionSchema,
  categoryId: z
    .number({ error: 'Choose a category' })
    .int('Choose a category')
    .positive('Choose a category'),
  excerpt: z
    .string({ error: 'Excerpt is required' })
    .trim()
    .min(1, 'Excerpt is required')
    .max(300, 'Excerpt must be at most 300 characters'),
  readTimeMin: z
    .number({ error: 'Read time must be a number' })
    .int('Read time must be a whole number')
    .min(1, 'Read time must be at least 1 minute')
    .max(120, 'Read time must be at most 120 minutes'),
  location: optionalText(120, 'Location'),
  isFeatured: z.boolean({ error: 'Featured must be true or false' }),
  coverMediaId: z.number().int().positive().nullable(),
};

interface CrossFieldValues {
  postType?: 'BLOG' | 'JOURNAL';
  location?: string | null;
  isFeatured?: boolean;
}

/** location is journal-only and isFeatured is blog-only (CHECKs on post). */
function checkTypeRules(value: CrossFieldValues, ctx: z.RefinementCtx): void {
  if (value.postType === 'BLOG' && value.location) {
    ctx.addIssue({
      code: 'custom',
      path: ['location'],
      message: 'Location is only for journal posts',
    });
  }
  if (value.postType === 'JOURNAL' && value.isFeatured) {
    ctx.addIssue({
      code: 'custom',
      path: ['isFeatured'],
      message: 'Only blog posts can be featured',
    });
  }
}

export const createPostBodySchema = z
  .object({
    ...postFields,
    location: postFields.location.optional().default(null),
    isFeatured: postFields.isFeatured.optional().default(false),
    coverMediaId: postFields.coverMediaId.optional().default(null),
    blocks: blocksSchema,
  })
  .superRefine(checkTypeRules);

export type CreatePostInput = z.infer<typeof createPostBodySchema>;
/** The editor's form values (before parsing). */
export type PostFormValues = z.input<typeof createPostBodySchema>;

export const updatePostBodySchema = z
  .object({
    title: postFields.title.optional(),
    slug: postFields.slug.optional(),
    postType: postFields.postType.optional(),
    categoryId: postFields.categoryId.optional(),
    excerpt: postFields.excerpt.optional(),
    readTimeMin: postFields.readTimeMin.optional(),
    location: postFields.location.optional(),
    isFeatured: postFields.isFeatured.optional(),
    coverMediaId: postFields.coverMediaId.optional(),
    status: postStatusSchema.optional(),
    blocks: blocksSchema.optional(),
  })
  .superRefine(checkTypeRules)
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Nothing to update',
  });

export type UpdatePostInput = z.infer<typeof updatePostBodySchema>;

export const replaceBlocksBodySchema = z.object({ blocks: blocksSchema });

export type ReplaceBlocksInput = z.infer<typeof replaceBlocksBodySchema>;

// ─── Query and params ───────────────────────────────────

export const listAdminPostsQuerySchema = z.object({
  status: postStatusSchema.optional(),
  type: sectionSchema.optional(),
  categoryId: z.coerce
    .number({ error: 'Category must be a number' })
    .int('Category must be a whole number')
    .positive('Category must be positive')
    .optional(),
  q: z
    .string()
    .trim()
    .max(100, 'Search must be at most 100 characters')
    .optional()
    .transform((value) => (value ? value : undefined)),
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
    .default(20),
});

export type ListAdminPostsQuery = z.infer<typeof listAdminPostsQuerySchema>;

export const postIdParamsSchema = z.object({
  id: z.coerce
    .number({ error: 'Id must be a number' })
    .int('Id must be a whole number')
    .positive('Id must be positive'),
});

export type PostIdParams = z.infer<typeof postIdParamsSchema>;
