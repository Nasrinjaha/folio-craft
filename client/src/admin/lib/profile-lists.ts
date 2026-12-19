// The client side of the profile-list pattern (docs/admin.md#profile): one entry per list says what
// differs. ListSection and ItemDialog are written once and read it.
import type { ComponentType } from 'react';

import type {
  ProfileListFormValues,
  ProfileListItems,
  ProfileListName,
  Tone,
} from '@my-portfolio/shared';

import {
  ExperienceFields,
  FactFields,
  ProjectFields,
  ServiceFields,
  SkillFields,
  SocialLinkFields,
  StoryParagraphFields,
} from '../components/profile/list-fields';
import type { ListFieldsProps } from '../components/profile/list-fields';
import { PLATFORM_LABEL, TONE_LABEL } from './profile-display';

/** What a row shows: its text plus one visual (icon, tone, colour swatch or image). */
export interface RowSummary {
  title: string;
  detail?: string;
  icon?: string;
  tone?: Tone;
  swatch?: string;
  imageUrl?: string;
}

export interface ListUiConfig<N extends ProfileListName> {
  name: N;
  title: string;
  /** Lower case, for buttons and toasts: "skill", "story paragraph". */
  itemLabel: string;
  description: string;
  emptyText: string;
  /** False for experiences, which are always sorted automatically. */
  sortable: boolean;
  Fields: ComponentType<ListFieldsProps<ProfileListItems[N]>>;
  defaults: () => ProfileListFormValues[N];
  toValues: (item: ProfileListItems[N]) => ProfileListFormValues[N];
  summary: (item: ProfileListItems[N]) => RowSummary;
}

type ListUiConfigs = { [N in ProfileListName]: ListUiConfig<N> };

export const PROFILE_LIST_UI: ListUiConfigs = {
  'social-links': {
    name: 'social-links',
    title: 'Social links',
    itemLabel: 'social link',
    description: 'Shown with your intro and in the footer.',
    emptyText: 'No social links yet. Add GitHub, LinkedIn, an email address or a handle.',
    sortable: true,
    Fields: SocialLinkFields,
    defaults: () => ({ platform: 'github', handleOrUrl: '' }),
    toValues: (item) => ({ platform: item.platform, handleOrUrl: item.handleOrUrl }),
    summary: (item) => ({ title: PLATFORM_LABEL[item.platform], detail: item.handleOrUrl }),
  },
  facts: {
    name: 'facts',
    title: 'Facts',
    itemLabel: 'fact',
    description: 'Short facts on the About page, such as where you are based.',
    emptyText: 'No facts yet. Add one, like "Based in: Dhaka".',
    sortable: true,
    Fields: FactFields,
    defaults: () => ({ icon: 'map-pin', label: '', value: '' }),
    toValues: (item) => ({
      icon: item.icon as ProfileListFormValues['facts']['icon'],
      label: item.label,
      value: item.value,
    }),
    summary: (item) => ({ title: item.label, detail: item.value, icon: item.icon }),
  },
  'story-paragraphs': {
    name: 'story-paragraphs',
    title: 'Story',
    itemLabel: 'story paragraph',
    description: 'The "how I got here" paragraphs on the About page, in this order.',
    emptyText: 'No story yet. Add the first paragraph.',
    sortable: true,
    Fields: StoryParagraphFields,
    defaults: () => ({ content: '' }),
    toValues: (item) => ({ content: item.content }),
    summary: (item) => ({ title: item.content }),
  },
  skills: {
    name: 'skills',
    title: 'Skills',
    itemLabel: 'skill',
    description: 'The skill tiles on the home page.',
    emptyText: 'No skills yet. Add the tools you work with.',
    sortable: true,
    Fields: SkillFields,
    defaults: () => ({ name: '', icon: 'code', tone: 'BLUE' }),
    toValues: (item) => ({
      name: item.name,
      icon: item.icon as ProfileListFormValues['skills']['icon'],
      tone: item.tone,
    }),
    summary: (item) => ({
      title: item.name,
      detail: TONE_LABEL[item.tone],
      icon: item.icon,
      tone: item.tone,
    }),
  },
  projects: {
    name: 'projects',
    title: 'Projects',
    itemLabel: 'project',
    description:
      'The projects on the home page. An image is optional; the colour shows without one.',
    emptyText: 'No projects yet. Add something you built.',
    sortable: true,
    Fields: ProjectFields,
    defaults: () => ({
      name: '',
      projectType: '',
      color: '#3E5BA9',
      url: '',
      imageMediaId: null,
    }),
    toValues: (item) => ({
      name: item.name,
      projectType: item.projectType,
      color: item.color,
      url: item.url ?? '',
      imageMediaId: item.imageMediaId,
    }),
    summary: (item) => ({
      title: item.name,
      detail: item.projectType,
      swatch: item.color,
      imageUrl: item.image?.secureUrl,
    }),
  },
  experiences: {
    name: 'experiences',
    title: 'Experience',
    itemLabel: 'experience',
    description: 'Sorted automatically: your current role first, then the newest start year.',
    emptyText: 'No experience yet. Add your current or a past role.',
    sortable: false,
    Fields: ExperienceFields,
    defaults: () => ({
      role: '',
      organization: '',
      startYear: new Date().getFullYear(),
      endYear: null,
      description: '',
      isCurrent: true,
    }),
    toValues: (item) => ({
      role: item.role,
      organization: item.organization,
      startYear: item.startYear,
      endYear: item.endYear,
      description: item.description ?? '',
      isCurrent: item.isCurrent,
    }),
    summary: (item) => ({
      title: `${item.role} · ${item.organization}`,
      detail: `${item.startYear} – ${item.isCurrent ? 'now' : (item.endYear ?? '')}`,
    }),
  },
  services: {
    name: 'services',
    title: 'Services',
    itemLabel: 'service',
    description: 'What you offer, shown on the home page.',
    emptyText: 'No services yet. Add what people can hire you for.',
    sortable: true,
    Fields: ServiceFields,
    defaults: () => ({ label: '', icon: 'sparkles', tone: 'BLUE' }),
    toValues: (item) => ({
      label: item.label,
      icon: item.icon as ProfileListFormValues['services']['icon'],
      tone: item.tone,
    }),
    summary: (item) => ({
      title: item.label,
      detail: TONE_LABEL[item.tone],
      icon: item.icon,
      tone: item.tone,
    }),
  },
};

/** The order the sections appear in on the page. */
export const PROFILE_LIST_ORDER: ProfileListName[] = [
  'social-links',
  'facts',
  'story-paragraphs',
  'skills',
  'projects',
  'experiences',
  'services',
];
