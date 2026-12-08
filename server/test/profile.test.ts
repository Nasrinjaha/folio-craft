import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import type { ApiFailure, ApiSuccess, PublicProfile } from '@my-portfolio/shared';

import { createApp } from '../src/app.js';

import { disconnectDb, resetDb, seedProfile } from './helpers/db.js';

const app = createApp();

const SECRET_KEYS = [
  'passwordHash',
  'failedLoginCount',
  'lockedUntil',
  'sessions',
  'ownerId',
  'sortOrder',
  'position',
  'createdAt',
  'updatedAt',
  'cloudinaryPublicId',
  'format',
  'bytes',
];

/** Every object key anywhere in a JSON value. */
function collectKeys(value: unknown, keys = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    for (const item of value) collectKeys(item, keys);
  } else if (value !== null && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      keys.add(key);
      collectKeys(child, keys);
    }
  }
  return keys;
}

function sortedKeys(value: object): string[] {
  return Object.keys(value).sort();
}

async function getProfile(): Promise<request.Response> {
  return request(app).get('/api/v1/profile');
}

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await disconnectDb();
});

describe('GET /api/v1/profile', () => {
  it('returns the public profile with the right shape', async () => {
    await seedProfile();

    const res = await getProfile();

    expect(res.status).toBe(200);
    const body = res.body as ApiSuccess<PublicProfile>;
    expect(body.success).toBe(true);

    const profile = body.data;
    expect(sortedKeys(profile)).toEqual(
      [
        'name',
        'initials',
        'role',
        'tagline',
        'intro',
        'quote',
        'email',
        'latestTrip',
        'resumeUrl',
        'photo',
        'socialLinks',
        'facts',
        'storyParagraphs',
        'skills',
        'projects',
        'experiences',
        'services',
      ].sort(),
    );
    expect(profile).toMatchObject({
      name: 'Test Owner',
      initials: 'TO',
      role: 'Full-stack developer',
      email: 'owner@example.com',
      latestTrip: 'Kyoto, Japan',
      resumeUrl: 'https://example.com/resume.pdf',
    });
    expect(profile.photo).toEqual({
      secureUrl: 'https://res.cloudinary.com/demo/image/upload/owner.webp',
      width: 800,
      height: 1000,
      altText: 'Portrait of the owner',
    });

    expect(sortedKeys(profile.socialLinks[0]!)).toEqual(['handleOrUrl', 'id', 'platform']);
    expect(sortedKeys(profile.facts[0]!)).toEqual(['icon', 'id', 'label', 'value']);
    expect(sortedKeys(profile.storyParagraphs[0]!)).toEqual(['content', 'id']);
    expect(sortedKeys(profile.skills[0]!)).toEqual(['icon', 'id', 'name', 'tone']);
    expect(sortedKeys(profile.projects[0]!)).toEqual(
      ['color', 'id', 'image', 'name', 'projectType', 'url'].sort(),
    );
    expect(sortedKeys(profile.experiences[0]!)).toEqual(
      ['description', 'endYear', 'id', 'isCurrent', 'organization', 'role', 'startYear'].sort(),
    );
    expect(sortedKeys(profile.services[0]!)).toEqual(['icon', 'id', 'label', 'tone']);
  });

  it('returns every list in display order', async () => {
    await seedProfile();

    const { data } = (await getProfile()).body as ApiSuccess<PublicProfile>;

    expect(data.socialLinks.map((link) => link.platform)).toEqual(['github', 'linkedin', 'mail']);
    expect(data.facts.map((fact) => fact.label)).toEqual(['Based in', 'Next trip']);
    expect(data.storyParagraphs.map((p) => p.content)).toEqual([
      'First paragraph.',
      'Second paragraph.',
      'Third paragraph.',
    ]);
    expect(data.skills.map((skill) => skill.name)).toEqual(['React', 'Express', 'TypeScript']);
    expect(data.projects.map((project) => project.name)).toEqual(['Shop', 'Blog CMS']);
    expect(data.services.map((service) => service.label)).toEqual(['Web apps', 'UI design']);

    // Current role first (even though Contractor started later), then start year descending.
    expect(data.experiences.map((job) => job.role)).toEqual([
      'Senior developer',
      'Contractor',
      'Junior developer',
    ]);
  });

  it('never exposes login, session or internal fields', async () => {
    await seedProfile();

    const res = await getProfile();
    const keys = collectKeys(res.body);

    for (const secret of SECRET_KEYS) {
      expect(keys.has(secret), `response must not contain "${secret}"`).toBe(false);
    }
    expect(JSON.stringify(res.body)).not.toContain('$argon2id$');
  });

  it('returns nulls and empty lists for a sparse profile', async () => {
    await seedProfile({ sparse: true });

    const res = await getProfile();

    expect(res.status).toBe(200);
    const { data } = res.body as ApiSuccess<PublicProfile>;
    expect(data.photo).toBeNull();
    expect(data.projects.every((project) => project.image === null)).toBe(true);
    expect(data.services).toEqual([]);
  });

  it('returns 404 PROFILE_NOT_FOUND when there is no owner', async () => {
    const res = await getProfile();

    expect(res.status).toBe(404);
    expect(res.body as ApiFailure).toEqual({
      success: false,
      error: { code: 'PROFILE_NOT_FOUND', message: 'Profile not found' },
    });
  });
});

describe('unknown routes', () => {
  it('returns 404 NOT_FOUND in the standard error shape', async () => {
    const res = await request(app).get('/api/v1/profil');

    expect(res.status).toBe(404);
    expect(res.body as ApiFailure).toEqual({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });
});
