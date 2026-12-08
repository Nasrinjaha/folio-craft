import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import type { ApiFailure, ApiSuccess, PostCard, PostDetail } from '@my-portfolio/shared';

import { createApp } from '../src/app.js';

import { disconnectDb, resetDb, seedPosts } from './helpers/db.js';
import type { SeededPosts } from './helpers/db.js';

const app = createApp();

const CARD_KEYS = [
  'category',
  'cover',
  'excerpt',
  'id',
  'isFeatured',
  'location',
  'postType',
  'publishedAt',
  'readTimeMin',
  'slug',
  'title',
];

const LEAK_KEYS = [
  'status',
  'ownerId',
  'categoryId',
  'coverMediaId',
  'position',
  'mediaId',
  'cloudinaryPublicId',
  'createdAt',
  'updatedAt',
];

const POST_NOT_FOUND = {
  success: false,
  error: { code: 'POST_NOT_FOUND', message: 'Post not found' },
};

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

function expectNoLeaks(body: unknown): void {
  const keys = collectKeys(body);
  for (const key of LEAK_KEYS) {
    expect(keys.has(key), `response must not contain "${key}"`).toBe(false);
  }
}

async function list(query = ''): Promise<ApiSuccess<PostCard[]>> {
  const res = await request(app).get(`/api/v1/posts${query}`);
  expect(res.status).toBe(200);
  return res.body as ApiSuccess<PostCard[]>;
}

function slugs(posts: PostCard[]): string[] {
  return posts.map((post) => post.slug);
}

let seeded: SeededPosts;

beforeEach(async () => {
  await resetDb();
  seeded = await seedPosts();
});

afterAll(async () => {
  await disconnectDb();
});

describe('GET /api/v1/posts', () => {
  it('lists published posts newest first, with default meta and no blocks', async () => {
    const body = await list();

    expect(body.success).toBe(true);
    expect(slugs(body.data)).toEqual(seeded.publishedNewestFirst);
    expect(body.meta).toEqual({ page: 1, limit: 12, total: 6 });

    for (const post of body.data) {
      expect(Object.keys(post).sort()).toEqual(CARD_KEYS);
    }
    expectNoLeaks(body);
  });

  it('returns card fields with the category name, cover and a calendar date', async () => {
    const body = await list('?featured=true');

    expect(body.data).toHaveLength(1);
    expect(body.data[0]).toEqual({
      id: expect.any(Number),
      slug: 'blog-a',
      title: 'Blog A',
      excerpt: 'An excerpt.',
      postType: 'BLOG',
      publishedAt: '2026-11-01',
      readTimeMin: 5,
      isFeatured: true,
      location: null,
      category: { id: expect.any(Number), name: 'Engineering' },
      cover: {
        secureUrl: 'https://res.cloudinary.com/demo/image/upload/cover.webp',
        width: 2100,
        height: 900,
        altText: 'Desk with a laptop',
      },
    });
  });

  it('filters by type', async () => {
    const body = await list('?type=JOURNAL');
    expect(slugs(body.data)).toEqual(['journal-a']);
    expect(body.meta?.total).toBe(1);
  });

  it('filters by category name, case-insensitively', async () => {
    const body = await list('?category=engineering');
    expect(slugs(body.data)).toEqual(['blog-c', 'blog-a', 'blog-d']);
    expect(body.meta?.total).toBe(3);
  });

  it('filters by featured=true and featured=false', async () => {
    expect(slugs((await list('?featured=true')).data)).toEqual(['blog-a']);
    expect(slugs((await list('?featured=false')).data)).toEqual([
      'blog-c',
      'blog-b',
      'blog-d',
      'journal-a',
      'blog-e',
    ]);
  });

  it('combines filters', async () => {
    const body = await list('?type=BLOG&category=Engineering&featured=false');
    expect(slugs(body.data)).toEqual(['blog-c', 'blog-d']);
    expect(body.meta?.total).toBe(2);
  });

  it('returns an empty list for an unknown category', async () => {
    const body = await list('?category=nope');
    expect(body.data).toEqual([]);
    expect(body.meta).toEqual({ page: 1, limit: 12, total: 0 });
  });

  it('paginates with page and limit', async () => {
    const body = await list('?limit=2&page=2');
    expect(slugs(body.data)).toEqual(['blog-a', 'blog-d']);
    expect(body.meta).toEqual({ page: 2, limit: 2, total: 6 });
  });

  it('returns an empty page past the end with the real total', async () => {
    const body = await list('?page=99');
    expect(body.data).toEqual([]);
    expect(body.meta).toEqual({ page: 99, limit: 12, total: 6 });
  });

  it.each([
    ['limit=51', 'limit'],
    ['limit=0', 'limit'],
    ['page=0', 'page'],
    ['page=abc', 'page'],
    ['type=NEWS', 'type'],
    ['featured=maybe', 'featured'],
  ])('rejects %s with 400 VALIDATION_ERROR', async (query, field) => {
    const res = await request(app).get(`/api/v1/posts?${query}`);

    expect(res.status).toBe(400);
    const body = res.body as ApiFailure;
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.details?.map((issue) => issue.path)).toEqual([[field]]);
    expect(body.error.details?.[0]?.message).toEqual(expect.any(String));
  });

  it('reports every invalid field at once', async () => {
    const res = await request(app).get('/api/v1/posts?limit=51&featured=maybe');

    expect(res.status).toBe(400);
    const paths = (res.body as ApiFailure).error.details?.map((issue) => issue.path[0]);
    expect(paths?.sort()).toEqual(['featured', 'limit']);
  });
});

describe('GET /api/v1/posts/:slug', () => {
  it('returns the post with its blocks in position order', async () => {
    const res = await request(app).get(`/api/v1/posts/${seeded.postWithBlocksSlug}`);

    expect(res.status).toBe(200);
    const post = (res.body as ApiSuccess<PostDetail>).data;

    expect(post.slug).toBe('blog-a');
    expect(post.category.name).toBe('Engineering');
    expect(post.cover?.altText).toBe('Desk with a laptop');
    expect(post.blocks.map((block) => block.blockType)).toEqual(['P', 'H2', 'IMAGE', 'PRE']);
    expect(Object.keys(post.blocks[0]!).sort()).toEqual(['blockType', 'content', 'id', 'media']);
    expectNoLeaks(res.body);
  });

  it('includes media only on IMAGE blocks', async () => {
    const res = await request(app).get(`/api/v1/posts/${seeded.postWithBlocksSlug}`);
    const { blocks } = (res.body as ApiSuccess<PostDetail>).data;

    const image = blocks.find((block) => block.blockType === 'IMAGE');
    expect(image).toMatchObject({
      content: 'A caption',
      media: {
        secureUrl: 'https://res.cloudinary.com/demo/image/upload/inline.webp',
        width: 1200,
        height: 800,
        altText: 'A diagram',
      },
    });
    for (const block of blocks.filter((b) => b.blockType !== 'IMAGE')) {
      expect(block.media).toBeNull();
    }
  });

  it('returns the same 404 for a missing slug and a draft', async () => {
    const missing = await request(app).get('/api/v1/posts/does-not-exist');
    const draft = await request(app).get(`/api/v1/posts/${seeded.draftBlogSlug}`);

    expect(missing.status).toBe(404);
    expect(draft.status).toBe(404);
    expect(missing.body).toEqual(POST_NOT_FOUND);
    expect(draft.body).toEqual(POST_NOT_FOUND);
  });

  it('rejects a malformed slug with 400', async () => {
    const res = await request(app).get('/api/v1/posts/Bad_Slug');

    expect(res.status).toBe(400);
    const body = res.body as ApiFailure;
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.details?.map((issue) => issue.path)).toEqual([['slug']]);
  });
});

describe('GET /api/v1/posts/:slug/related', () => {
  it('returns up to 3 other published posts of the same type, newest first', async () => {
    const res = await request(app).get('/api/v1/posts/blog-a/related');

    expect(res.status).toBe(200);
    const related = (res.body as ApiSuccess<PostCard[]>).data;
    // blog-e is the 4th candidate, cut by the limit; the draft and journal posts never appear.
    expect(slugs(related)).toEqual(['blog-c', 'blog-b', 'blog-d']);
    for (const post of related) {
      expect(Object.keys(post).sort()).toEqual(CARD_KEYS);
    }
  });

  it('never includes drafts', async () => {
    const res = await request(app).get(`/api/v1/posts/${seeded.journalSlug}/related`);

    expect(res.status).toBe(200);
    // The only other journal post is a draft.
    expect((res.body as ApiSuccess<PostCard[]>).data).toEqual([]);
  });

  it('returns the same 404 for a missing slug and a draft', async () => {
    const missing = await request(app).get('/api/v1/posts/does-not-exist/related');
    const draft = await request(app).get(`/api/v1/posts/${seeded.draftJournalSlug}/related`);

    expect(missing.status).toBe(404);
    expect(draft.status).toBe(404);
    expect(missing.body).toEqual(POST_NOT_FOUND);
    expect(draft.body).toEqual(POST_NOT_FOUND);
  });
});
