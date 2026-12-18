import { vi } from 'vitest';

import type { PostCard, PublicProfile } from '@my-portfolio/shared';

export type Reply = { status: number; body: unknown } | 'pending';

export function ok(data: unknown): Reply {
  return { status: 200, body: { success: true, data } };
}

export function fail(status: number, code: string, message: string): Reply {
  return { status, body: { success: false, error: { code, message } } };
}

/**
 * Stubs global fetch. `routes` maps "/profile" or "/posts?featured=true" (the path after /api/v1)
 * to a reply, or to a function so a test can change the reply between calls.
 */
export function stubApi(routes: Record<string, Reply | (() => Reply)>) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input), 'http://localhost');
    const key = `${url.pathname.replace(/^\/api\/v1/, '')}${url.search}`;
    const entry = routes[key];
    const reply = typeof entry === 'function' ? entry() : entry;
    if (!reply) throw new Error(`Unexpected request: ${key}`);
    if (reply === 'pending') return new Promise<Response>(() => {});
    return new Response(JSON.stringify(reply.body), {
      status: reply.status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export const PROFILE: PublicProfile = {
  name: 'Nadia Rahman',
  initials: 'NR',
  role: 'Full-stack developer',
  tagline: 'I build calm, fast web apps.',
  intro: 'I write about engineering, design and travel.',
  quote: null,
  email: 'hello@example.com',
  latestTrip: null,
  resumeUrl: null,
  photo: null,
  socialLinks: [
    { id: 1, platform: 'github', handleOrUrl: 'nadia' },
    { id: 2, platform: 'linkedin', handleOrUrl: 'https://www.linkedin.com/in/nadia-r' },
    { id: 3, platform: 'mail', handleOrUrl: 'hello@example.com' },
    { id: 4, platform: 'at-sign', handleOrUrl: '@nadia' },
  ],
  facts: [{ id: 1, icon: 'map-pin', label: 'Based in', value: 'Dhaka' }],
  storyParagraphs: [],
  skills: [
    { id: 1, name: 'React', icon: 'atom', tone: 'BLUE' },
    { id: 2, name: 'Postgres', icon: 'database', tone: 'STEEL' },
  ],
  projects: [
    {
      id: 1,
      name: 'Shop',
      projectType: 'E-commerce',
      color: '#3E5BA9',
      url: 'https://shop.example.com',
      image: {
        secureUrl: 'https://res.cloudinary.com/demo/shop.webp',
        width: 400,
        height: 400,
        altText: 'Shop home page',
      },
    },
    { id: 2, name: 'Notes', projectType: 'Blog CMS', color: '#526A91', url: null, image: null },
  ],
  experiences: [
    {
      id: 1,
      role: 'Senior Engineer',
      organization: 'Acme',
      startYear: 2023,
      endYear: null,
      description: 'Leads the web team.',
      isCurrent: true,
    },
    {
      id: 2,
      role: 'Engineer',
      organization: 'Globex',
      startYear: 2020,
      endYear: 2023,
      description: null,
      isCurrent: false,
    },
  ],
  services: [{ id: 1, label: 'Web apps', icon: 'layout', tone: 'SKY' }],
};

function post(id: number, slug: string, overrides: Partial<PostCard> = {}): PostCard {
  return {
    id,
    slug,
    title: `Post ${slug}`,
    excerpt: `Excerpt for ${slug}.`,
    postType: 'BLOG',
    publishedAt: '2026-11-20',
    readTimeMin: 5,
    isFeatured: false,
    location: null,
    category: { id: 1, name: 'Engineering' },
    cover: null,
    ...overrides,
  };
}

export const FEATURED_POSTS: PostCard[] = [
  post(1, 'shipping-a-portfolio', { title: 'Shipping a portfolio', isFeatured: true }),
  post(2, 'designing-with-tokens', { title: 'Designing with tokens', isFeatured: true }),
];

export const JOURNAL_POSTS: PostCard[] = [
  post(10, 'a-week-in-kyoto', {
    title: 'A week in Kyoto',
    postType: 'JOURNAL',
    location: 'Kyoto, Japan',
    publishedAt: '2026-09-01',
    category: { id: 3, name: 'Travel' },
  }),
  post(11, 'slow-mornings', {
    title: 'Slow mornings',
    postType: 'JOURNAL',
    category: { id: 4, name: 'Daily life' },
  }),
  post(12, 'the-lighthouse', {
    title: 'The lighthouse',
    postType: 'JOURNAL',
    category: { id: 5, name: 'Stories' },
  }),
];

export const ROUTES = {
  profile: '/profile',
  featured: '/posts?featured=true',
  journal: '/posts?type=JOURNAL&limit=3',
} as const;
