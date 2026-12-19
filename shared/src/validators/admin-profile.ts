// Admin profile input (docs/api.md#profile, #profile-lists). The API routes and the admin forms
// (react-hook-form + zodResolver) use these same schemas.
import { z } from 'zod';

import type { ProfileListName } from '../admin-profile.js';
import type { ValidationIssue } from '../api.js';
import { ICON_NAMES } from '../icons.js';

// ─── Building blocks ────────────────────────────────────

const URL_MAX = 2_000;

function requiredText(label: string, max: number) {
  return z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);
}

/** Optional text: "" and null are stored as null. */
function optionalText(label: string, max: number) {
  return z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .nullable()
    .transform((value) => (value ? value : null));
}

export function isWebUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value.trim());
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}

/** An optional http(s) link (docs/security.md): javascript: and other schemes are refused. */
function optionalWebUrl(label: string) {
  return z
    .string()
    .trim()
    .max(URL_MAX, `${label} must be at most ${URL_MAX} characters`)
    .nullable()
    .transform((value) => (value ? value : null))
    .refine((value) => value === null || isWebUrl(value), {
      message: `${label} must start with https:// or http://`,
    });
}

const mediaIdSchema = z
  .number({ error: 'Choose an image' })
  .int('Choose an image')
  .positive('Choose an image')
  .nullable();

export const iconSchema = z.enum(ICON_NAMES, { error: 'Choose an icon from the list' });

export const toneSchema = z.enum(['BLUE', 'SKY', 'STEEL'], {
  error: 'Tone must be Blue, Sky or Steel',
});

export const SOCIAL_PLATFORMS = ['linkedin', 'github', 'mail', 'at-sign'] as const;

export const socialPlatformSchema = z.enum(SOCIAL_PLATFORMS, {
  error: 'Platform must be LinkedIn, GitHub, Mail or @',
});

const nothingToUpdate = {
  message: 'Nothing to update',
};

function hasAnyField(value: Record<string, unknown>): boolean {
  return Object.values(value).some((field) => field !== undefined);
}

// ─── Profile ────────────────────────────────────────────

/** Every editable profile field. Login fields are not here, so they are always stripped. */
export const profileFieldsSchema = z.object({
  name: requiredText('Name', 80),
  initials: requiredText('Initials', 4),
  role: requiredText('Role', 80),
  tagline: requiredText('Tagline', 160),
  intro: requiredText('Intro', 600),
  quote: optionalText('Quote', 300),
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .min(1, 'Email is required')
    .max(254, 'Email must be at most 254 characters')
    .pipe(z.email('Enter a valid email address')),
  latestTrip: optionalText('Latest trip', 120),
  resumeUrl: optionalWebUrl('Résumé link'),
  photoMediaId: mediaIdSchema,
});

/** The profile form's values (before parsing). */
export type ProfileFormValues = z.input<typeof profileFieldsSchema>;

export const updateProfileBodySchema = profileFieldsSchema
  .partial()
  .refine(hasAnyField, nothingToUpdate);

export type UpdateProfileInput = z.infer<typeof updateProfileBodySchema>;

// ─── List fields ────────────────────────────────────────

const socialLinkFields = {
  platform: socialPlatformSchema,
  handleOrUrl: requiredText('Handle or link', 200),
};

/** A full link must be http(s); a mail platform needs an email address. */
function checkSocialLink(
  value: { platform?: string; handleOrUrl?: string },
  ctx: z.RefinementCtx,
): void {
  const handle = value.handleOrUrl;
  if (!handle) return;
  if (value.platform === 'mail') {
    if (!z.email().safeParse(handle).success) {
      ctx.addIssue({
        code: 'custom',
        path: ['handleOrUrl'],
        message: 'Enter an email address',
      });
    }
    return;
  }
  if (handle.includes('://') && !isWebUrl(handle)) {
    ctx.addIssue({
      code: 'custom',
      path: ['handleOrUrl'],
      message: 'A link must start with https:// or http://',
    });
  }
}

const factFields = {
  icon: iconSchema,
  label: requiredText('Label', 40),
  value: requiredText('Value', 80),
};

const storyParagraphFields = {
  content: requiredText('Paragraph', 2_000),
};

const skillFields = {
  name: requiredText('Name', 40),
  icon: iconSchema,
  tone: toneSchema,
};

const projectFields = {
  name: requiredText('Name', 80),
  projectType: requiredText('Type', 60),
  color: z
    .string({ error: 'Colour is required' })
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Use a hex colour like #3E5BA9'),
  url: optionalWebUrl('Link'),
  imageMediaId: mediaIdSchema,
};

const MIN_YEAR = 1950;

const yearSchema = (label: string) =>
  z
    .number({ error: `${label} must be a year` })
    .int(`${label} must be a year`)
    .min(MIN_YEAR, `${label} must be ${MIN_YEAR} or later`)
    .refine((year) => year <= new Date().getFullYear() + 1, `${label} can't be in the future`);

const experienceFields = {
  role: requiredText('Role', 80),
  organization: requiredText('Organization', 80),
  startYear: yearSchema('Start year'),
  endYear: yearSchema('End year').nullable(),
  description: optionalText('Description', 600),
  isCurrent: z.boolean({ error: 'Current must be true or false' }),
};

const serviceFields = {
  label: requiredText('Label', 60),
  icon: iconSchema,
  tone: toneSchema,
};

export interface ExperienceYears {
  startYear?: number;
  endYear?: number | null;
  isCurrent?: boolean;
}

/**
 * The experience CHECKs (experience_current_iff_no_end, experience_years_order) as field errors.
 * Run on create, and by the server on the merged row for a PATCH.
 */
export function experienceYearIssues(value: ExperienceYears): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const { startYear, endYear, isCurrent } = value;
  if (isCurrent === true && endYear !== null && endYear !== undefined) {
    issues.push({ path: ['endYear'], message: 'Leave the end year empty for a current role' });
  } else if (isCurrent === false && endYear === null) {
    issues.push({
      path: ['endYear'],
      message: 'Add an end year, or mark this as your current role',
    });
  }
  if (typeof startYear === 'number' && typeof endYear === 'number' && startYear > endYear) {
    issues.push({ path: ['endYear'], message: "End year can't be before the start year" });
  }
  return issues;
}

function checkExperienceYears(value: ExperienceYears, ctx: z.RefinementCtx): void {
  for (const issue of experienceYearIssues(value)) {
    ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message });
  }
}

// ─── List schemas ───────────────────────────────────────
// Create: every field (optional ones default to null). Update: any subset, at least one.
// The update objects are built from fields without defaults, so a missing key stays missing.

export const socialLinkBodySchema = z.object(socialLinkFields).superRefine(checkSocialLink);
export const updateSocialLinkBodySchema = z
  .object(socialLinkFields)
  .partial()
  .superRefine(checkSocialLink)
  .refine(hasAnyField, nothingToUpdate);

export const factBodySchema = z.object(factFields);
export const updateFactBodySchema = z
  .object(factFields)
  .partial()
  .refine(hasAnyField, nothingToUpdate);

export const storyParagraphBodySchema = z.object(storyParagraphFields);
export const updateStoryParagraphBodySchema = z
  .object(storyParagraphFields)
  .partial()
  .refine(hasAnyField, nothingToUpdate);

export const skillBodySchema = z.object(skillFields);
export const updateSkillBodySchema = z
  .object(skillFields)
  .partial()
  .refine(hasAnyField, nothingToUpdate);

export const projectBodySchema = z.object({
  ...projectFields,
  url: projectFields.url.optional().default(null),
  imageMediaId: projectFields.imageMediaId.optional().default(null),
});
export const updateProjectBodySchema = z
  .object(projectFields)
  .partial()
  .refine(hasAnyField, nothingToUpdate);

export const experienceBodySchema = z
  .object({
    ...experienceFields,
    endYear: experienceFields.endYear.optional().default(null),
    description: experienceFields.description.optional().default(null),
  })
  .superRefine(checkExperienceYears);
// The years rule needs the stored row too, so the server re-checks the merged values.
export const updateExperienceBodySchema = z
  .object(experienceFields)
  .partial()
  .refine(hasAnyField, nothingToUpdate);

export const serviceBodySchema = z.object(serviceFields);
export const updateServiceBodySchema = z
  .object(serviceFields)
  .partial()
  .refine(hasAnyField, nothingToUpdate);

export type SocialLinkInput = z.infer<typeof socialLinkBodySchema>;
export type FactInput = z.infer<typeof factBodySchema>;
export type StoryParagraphInput = z.infer<typeof storyParagraphBodySchema>;
export type SkillInput = z.infer<typeof skillBodySchema>;
export type ProjectInput = z.infer<typeof projectBodySchema>;
export type ExperienceInput = z.infer<typeof experienceBodySchema>;
export type ServiceInput = z.infer<typeof serviceBodySchema>;

/** Create and update schemas for each list, by its URL name. */
export const profileListSchemas = {
  'social-links': { create: socialLinkBodySchema, update: updateSocialLinkBodySchema },
  facts: { create: factBodySchema, update: updateFactBodySchema },
  'story-paragraphs': { create: storyParagraphBodySchema, update: updateStoryParagraphBodySchema },
  skills: { create: skillBodySchema, update: updateSkillBodySchema },
  projects: { create: projectBodySchema, update: updateProjectBodySchema },
  experiences: { create: experienceBodySchema, update: updateExperienceBodySchema },
  services: { create: serviceBodySchema, update: updateServiceBodySchema },
} as const satisfies Record<ProfileListName, { create: z.ZodType; update: z.ZodType }>;

/** The form values each list's add / edit dialog works with (before parsing). */
export interface ProfileListFormValues {
  'social-links': z.input<typeof socialLinkBodySchema>;
  facts: z.input<typeof factBodySchema>;
  'story-paragraphs': z.input<typeof storyParagraphBodySchema>;
  skills: z.input<typeof skillBodySchema>;
  projects: z.input<typeof projectBodySchema>;
  experiences: z.input<typeof experienceBodySchema>;
  services: z.input<typeof serviceBodySchema>;
}

// ─── Order and params ───────────────────────────────────

export const REORDER_MAX = 200;

export const reorderBodySchema = z.object({
  ids: z
    .array(
      z
        .number({ error: 'Ids must be numbers' })
        .int('Ids must be whole numbers')
        .positive('Ids must be positive'),
      { error: 'ids is required' },
    )
    .min(1, 'ids needs at least one id')
    .max(REORDER_MAX, `ids can have at most ${REORDER_MAX} items`)
    .refine((ids) => new Set(ids).size === ids.length, 'ids must not repeat'),
});

export type ReorderInput = z.infer<typeof reorderBodySchema>;

export const profileItemIdParamsSchema = z.object({
  id: z.coerce
    .number({ error: 'Id must be a number' })
    .int('Id must be a whole number')
    .positive('Id must be positive'),
});

export type ProfileItemIdParams = z.infer<typeof profileItemIdParamsSchema>;
