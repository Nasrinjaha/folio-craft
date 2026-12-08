import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import type { ApiFailure, ApiSuccess, CategoryWithCount } from '@my-portfolio/shared';

import { createApp } from '../src/app.js';

import { disconnectDb, resetDb, seedPosts } from './helpers/db.js';

const app = createApp();

function summary(categories: CategoryWithCount[]): Array<[string, string, number]> {
  return categories.map((category) => [category.section, category.name, category.postCount]);
}

beforeEach(async () => {
  await resetDb();
  await seedPosts();
});

afterAll(async () => {
  await disconnectDb();
});

describe('GET /api/v1/categories', () => {
  it('lists every category with its published post count only', async () => {
    const res = await request(app).get('/api/v1/categories');

    expect(res.status).toBe(200);
    const body = res.body as ApiSuccess<CategoryWithCount[]>;
    expect(body.success).toBe(true);
    // Engineering has a draft and Travel has a draft: neither is counted.
    expect(summary(body.data)).toEqual([
      ['BLOG', 'Design', 2],
      ['BLOG', 'Engineering', 3],
      ['JOURNAL', 'Stories', 0],
      ['JOURNAL', 'Travel', 1],
    ]);
    expect(Object.keys(body.data[0]!).sort()).toEqual(['id', 'name', 'postCount', 'section']);
  });

  it('filters by section', async () => {
    const res = await request(app).get('/api/v1/categories?section=JOURNAL');

    expect(res.status).toBe(200);
    expect(summary((res.body as ApiSuccess<CategoryWithCount[]>).data)).toEqual([
      ['JOURNAL', 'Stories', 0],
      ['JOURNAL', 'Travel', 1],
    ]);
  });

  it('rejects an unknown section with 400 VALIDATION_ERROR', async () => {
    const res = await request(app).get('/api/v1/categories?section=NEWS');

    expect(res.status).toBe(400);
    const body = res.body as ApiFailure;
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.details?.map((issue) => issue.path)).toEqual([['section']]);
  });
});
