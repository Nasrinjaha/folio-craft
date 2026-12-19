// The seven profile lists (docs/api.md#profile-lists). Each config is the only list-specific
// code: the routes and service are shared.
import { experienceYearIssues, profileListSchemas } from '@my-portfolio/shared';
import type {
  AdminExperience,
  AdminProfileFact,
  AdminProject,
  AdminService,
  AdminSkill,
  AdminSocialLink,
  AdminStoryParagraph,
  SocialPlatform,
} from '@my-portfolio/shared';

import type { Prisma } from '../../generated/prisma/client.js';
import { adminMediaRefSelect } from '../media-select.js';
import { defineList } from './config.js';
import type { AnyProfileListConfig } from './config.js';

// Lists the owner orders by hand; ties (old rows) fall back to creation order.
const bySortOrder = [{ sortOrder: 'asc' }, { id: 'asc' }] as const;

const socialLinkSelect = {
  id: true,
  platform: true,
  handleOrUrl: true,
} satisfies Prisma.SocialLinkSelect;

const factSelect = {
  id: true,
  icon: true,
  label: true,
  value: true,
} satisfies Prisma.ProfileFactSelect;

const storyParagraphSelect = { id: true, content: true } satisfies Prisma.StoryParagraphSelect;

const skillSelect = { id: true, name: true, icon: true, tone: true } satisfies Prisma.SkillSelect;

const projectSelect = {
  id: true,
  name: true,
  projectType: true,
  color: true,
  url: true,
  imageMediaId: true,
  image: { select: adminMediaRefSelect },
} satisfies Prisma.ProjectSelect;

const experienceSelect = {
  id: true,
  role: true,
  organization: true,
  startYear: true,
  endYear: true,
  description: true,
  isCurrent: true,
} satisfies Prisma.ExperienceSelect;

const serviceSelect = {
  id: true,
  label: true,
  icon: true,
  tone: true,
} satisfies Prisma.ServiceSelect;

export const PROFILE_LISTS: readonly AnyProfileListConfig[] = [
  defineList({
    name: 'social-links',
    model: 'socialLink',
    label: 'social link',
    orderField: 'sortOrder',
    orderBy: bySortOrder,
    select: socialLinkSelect,
    // Stored platforms are only ever written through the schema's enum.
    toItem: (row: Prisma.SocialLinkGetPayload<{ select: typeof socialLinkSelect }>) =>
      ({ ...row, platform: row.platform as SocialPlatform }) satisfies AdminSocialLink,
    createSchema: profileListSchemas['social-links'].create,
    updateSchema: profileListSchemas['social-links'].update,
  }),
  defineList({
    name: 'facts',
    model: 'profileFact',
    label: 'fact',
    orderField: 'sortOrder',
    orderBy: bySortOrder,
    select: factSelect,
    toItem: (row: Prisma.ProfileFactGetPayload<{ select: typeof factSelect }>) =>
      ({ ...row }) satisfies AdminProfileFact,
    createSchema: profileListSchemas.facts.create,
    updateSchema: profileListSchemas.facts.update,
  }),
  defineList({
    name: 'story-paragraphs',
    model: 'storyParagraph',
    label: 'story paragraph',
    orderField: 'position',
    orderBy: { position: 'asc' },
    select: storyParagraphSelect,
    toItem: (row: Prisma.StoryParagraphGetPayload<{ select: typeof storyParagraphSelect }>) =>
      ({ ...row }) satisfies AdminStoryParagraph,
    createSchema: profileListSchemas['story-paragraphs'].create,
    updateSchema: profileListSchemas['story-paragraphs'].update,
  }),
  defineList({
    name: 'skills',
    model: 'skill',
    label: 'skill',
    orderField: 'sortOrder',
    orderBy: bySortOrder,
    select: skillSelect,
    toItem: (row: Prisma.SkillGetPayload<{ select: typeof skillSelect }>) =>
      ({ ...row }) satisfies AdminSkill,
    createSchema: profileListSchemas.skills.create,
    updateSchema: profileListSchemas.skills.update,
    uniqueField: { field: 'name', message: 'You already have a skill with that name' },
  }),
  defineList({
    name: 'projects',
    model: 'project',
    label: 'project',
    orderField: 'sortOrder',
    orderBy: bySortOrder,
    select: projectSelect,
    toItem: (row: Prisma.ProjectGetPayload<{ select: typeof projectSelect }>) =>
      ({ ...row, image: row.image ? { ...row.image } : null }) satisfies AdminProject,
    createSchema: profileListSchemas.projects.create,
    updateSchema: profileListSchemas.projects.update,
    mediaField: 'imageMediaId',
  }),
  defineList({
    name: 'experiences',
    model: 'experience',
    label: 'experience',
    // Always sorted automatically: current role first, then the newest start year.
    orderField: null,
    orderBy: [{ isCurrent: 'desc' }, { startYear: 'desc' }, { id: 'asc' }],
    select: experienceSelect,
    toItem: (row: Prisma.ExperienceGetPayload<{ select: typeof experienceSelect }>) =>
      ({ ...row }) satisfies AdminExperience,
    createSchema: profileListSchemas.experiences.create,
    updateSchema: profileListSchemas.experiences.update,
    validateMerged: (merged: AdminExperience) => experienceYearIssues(merged),
  }),
  defineList({
    name: 'services',
    model: 'service',
    label: 'service',
    orderField: 'sortOrder',
    orderBy: bySortOrder,
    select: serviceSelect,
    toItem: (row: Prisma.ServiceGetPayload<{ select: typeof serviceSelect }>) =>
      ({ ...row }) satisfies AdminService,
    createSchema: profileListSchemas.services.create,
    updateSchema: profileListSchemas.services.update,
  }),
];
