import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import type { ApiFailure } from '@my-portfolio/shared';

import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { subscribeRateLimit } from '../src/middleware/rate-limit.js';

import { disconnectDb, resetDb, seedOwner } from './helpers/db.js';

const app = createApp();

const SUBSCRIBED = { success: true, data: { subscribed: true } };

function signUp(body: Record<string, unknown>): request.Test {
  return request(app).post('/api/v1/subscribers').send(body);
}

let ownerId: number;

beforeEach(async () => {
  await resetDb();
  ownerId = await seedOwner();
  await subscribeRateLimit.store.resetAll();
});

afterAll(async () => {
  await disconnectDb();
});

describe('POST /api/v1/subscribers', () => {
  it('stores a new email and returns the fixed response', async () => {
    const res = await signUp({ email: 'reader@example.com', source: 'POST' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(SUBSCRIBED);

    const rows = await prisma.subscriber.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      ownerId,
      email: 'reader@example.com',
      source: 'POST',
      isActive: true,
    });
  });

  it('treats the same email in a different case as one subscriber, with the same response', async () => {
    const first = await signUp({ email: 'Reader@Example.com', source: 'BLOG' });
    const second = await signUp({ email: 'reader@example.COM', source: 'ABOUT' });

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(second.body).toEqual(first.body);
    expect(await prisma.subscriber.count()).toBe(1);
  });

  it('reactivates an inactive subscriber without adding a row', async () => {
    await prisma.subscriber.create({
      data: { ownerId, email: 'gone@example.com', source: 'BLOG', isActive: false },
    });

    const res = await signUp({ email: 'GONE@example.com', source: 'POST' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(SUBSCRIBED);
    const rows = await prisma.subscriber.findMany();
    expect(rows).toHaveLength(1);
    // Only isActive changes; the original source is kept.
    expect(rows[0]).toMatchObject({ isActive: true, source: 'BLOG' });
  });

  it('ignores ownerId and isActive sent in the body', async () => {
    const res = await signUp({
      email: 'sneaky@example.com',
      source: 'BLOG',
      ownerId: 999,
      isActive: false,
    });

    expect(res.status).toBe(200);
    const row = await prisma.subscriber.findFirstOrThrow();
    expect(row.ownerId).toBe(ownerId);
    expect(row.isActive).toBe(true);
  });

  it.each([
    ['an invalid email', { email: 'not-an-email', source: 'BLOG' }, 'email'],
    ['a too-long email', { email: `${'a'.repeat(250)}@x.com`, source: 'BLOG' }, 'email'],
    ['a missing email', { source: 'BLOG' }, 'email'],
    ['an unknown source', { email: 'reader@example.com', source: 'HOME' }, 'source'],
  ])('rejects %s with 400 VALIDATION_ERROR', async (_name, body, field) => {
    const res = await signUp(body);

    expect(res.status).toBe(400);
    const error = (res.body as ApiFailure).error;
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.details?.map((issue) => issue.path)).toEqual([[field]]);
    expect(await prisma.subscriber.count()).toBe(0);
  });

  it('allows 5 requests per IP, then returns 429 RATE_LIMITED', async () => {
    for (let i = 0; i < 5; i += 1) {
      const res = await signUp({ email: `reader${i}@example.com`, source: 'BLOG' });
      expect(res.status).toBe(200);
    }

    const blocked = await signUp({ email: 'reader5@example.com', source: 'BLOG' });

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      success: false,
      error: { code: 'RATE_LIMITED', message: 'Too many requests, try again later' },
    });
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
    // The blocked request never reached the database.
    expect(await prisma.subscriber.count()).toBe(5);
  });
});
