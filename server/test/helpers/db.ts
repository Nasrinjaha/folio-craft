// Test database helpers: empty every app table, and seed a profile whose rows are
// inserted out of display order, so the tests prove the API sorts them.
import type { Prisma } from '../../src/generated/prisma/client.js';
import { prisma } from '../../src/lib/prisma.js';

const APP_TABLES = [
  'admin_session',
  'post_block',
  'post',
  'category',
  'social_link',
  'profile_fact',
  'story_paragraph',
  'skill',
  'project',
  'experience',
  'service',
  'subscriber',
  'site_owner',
  'media',
];

export async function resetDb(): Promise<void> {
  // Fixed table names, no user input: safe to inline.
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE ${APP_TABLES.join(', ')} RESTART IDENTITY CASCADE`,
  );
}

export interface SeedOptions {
  /** Owner without a photo, a project without an image, and no services. */
  sparse?: boolean;
}

export async function seedProfile({ sparse = false }: SeedOptions = {}): Promise<void> {
  const photo = sparse
    ? null
    : await prisma.media.create({
        data: {
          cloudinaryPublicId: 'portfolio/owner',
          secureUrl: 'https://res.cloudinary.com/demo/image/upload/owner.webp',
          width: 800,
          height: 1000,
          format: 'webp',
          bytes: 120_000,
          altText: 'Portrait of the owner',
        },
      });

  const projectImage = await prisma.media.create({
    data: {
      cloudinaryPublicId: 'portfolio/project',
      secureUrl: 'https://res.cloudinary.com/demo/image/upload/project.webp',
      width: 1200,
      height: 800,
      format: 'webp',
      bytes: 90_000,
      altText: 'Shop home page',
    },
  });

  const owner = await prisma.siteOwner.create({
    data: {
      name: 'Test Owner',
      initials: 'TO',
      role: 'Full-stack developer',
      tagline: 'Building calm software',
      intro: 'I build web apps.',
      quote: 'Simple is hard.',
      email: 'owner@example.com',
      latestTrip: 'Kyoto, Japan',
      resumeUrl: 'https://example.com/resume.pdf',
      photoMediaId: photo?.id ?? null,
      passwordHash: '$argon2id$v=19$m=19456,t=2,p=1$c2FsdHNhbHQ$aGFzaGhhc2g',
      failedLoginCount: 2,
      lockedUntil: new Date('2030-01-01T00:00:00Z'),
    },
  });
  const ownerId = owner.id;

  await prisma.adminSession.create({
    data: {
      ownerId,
      tokenHash: 'a'.repeat(64),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  // Inserted out of order on purpose: sortOrder 2, 0, 1.
  await prisma.socialLink.createMany({
    data: [
      { ownerId, platform: 'mail', handleOrUrl: 'owner@example.com', sortOrder: 2 },
      { ownerId, platform: 'github', handleOrUrl: 'https://github.com/owner', sortOrder: 0 },
      { ownerId, platform: 'linkedin', handleOrUrl: 'https://linkedin.com/in/owner', sortOrder: 1 },
    ],
  });

  await prisma.profileFact.createMany({
    data: [
      { ownerId, icon: 'plane', label: 'Next trip', value: 'Seoul', sortOrder: 1 },
      { ownerId, icon: 'map-pin', label: 'Based in', value: 'Dhaka', sortOrder: 0 },
    ],
  });

  await prisma.storyParagraph.createMany({
    data: [
      { ownerId, position: 2, content: 'Third paragraph.' },
      { ownerId, position: 0, content: 'First paragraph.' },
      { ownerId, position: 1, content: 'Second paragraph.' },
    ],
  });

  await prisma.skill.createMany({
    data: [
      { ownerId, name: 'TypeScript', icon: 'code', tone: 'STEEL', sortOrder: 2 },
      { ownerId, name: 'React', icon: 'atom', tone: 'BLUE', sortOrder: 0 },
      { ownerId, name: 'Express', icon: 'server', tone: 'SKY', sortOrder: 1 },
    ],
  });

  await prisma.project.createMany({
    data: [
      {
        ownerId,
        name: 'Blog CMS',
        projectType: 'Blog CMS',
        color: '#526A91',
        url: null,
        imageMediaId: null,
        sortOrder: 1,
      },
      {
        ownerId,
        name: 'Shop',
        projectType: 'E-commerce',
        color: '#3E5BA9',
        url: 'https://shop.example.com',
        imageMediaId: sparse ? null : projectImage.id,
        sortOrder: 0,
      },
    ],
  });

  // The past job started later than the current one, so "current first" is really tested.
  await prisma.experience.createMany({
    data: [
      {
        ownerId,
        role: 'Junior developer',
        organization: 'Old Co',
        startYear: 2018,
        endYear: 2020,
        description: 'First job.',
        isCurrent: false,
      },
      {
        ownerId,
        role: 'Senior developer',
        organization: 'Now Co',
        startYear: 2021,
        endYear: null,
        description: 'Current job.',
        isCurrent: true,
      },
      {
        ownerId,
        role: 'Contractor',
        organization: 'Side Co',
        startYear: 2022,
        endYear: 2023,
        description: null,
        isCurrent: false,
      },
    ],
  });

  if (!sparse) {
    await prisma.service.createMany({
      data: [
        { ownerId, label: 'UI design', icon: 'palette', tone: 'SKY', sortOrder: 1 },
        { ownerId, label: 'Web apps', icon: 'layout', tone: 'BLUE', sortOrder: 0 },
      ],
    });
  }
}

export async function disconnectDb(): Promise<void> {
  await prisma.$disconnect();
}

/** A minimal site owner with only the required fields. Returns its id. */
export async function seedOwner(): Promise<number> {
  const owner = await prisma.siteOwner.create({
    data: {
      name: 'Post Owner',
      initials: 'PO',
      role: 'Writer',
      tagline: 'Writing things',
      intro: 'I write.',
      email: 'writer@example.com',
      passwordHash: '$argon2id$v=19$m=19456,t=2,p=1$c2FsdHNhbHQ$aGFzaGhhc2g',
    },
    select: { id: true },
  });
  return owner.id;
}

export interface SeededPosts {
  /** Published slugs, in the order the list should return them (newest first). */
  publishedNewestFirst: string[];
  draftBlogSlug: string;
  draftJournalSlug: string;
  /** Published blog post with blocks inserted out of position order. */
  postWithBlocksSlug: string;
  journalSlug: string;
}

/**
 * Categories: Engineering, Design (BLOG); Travel, Stories (JOURNAL; Stories has no posts).
 * Posts are created in id order a, b, c, d, e, drafts, journal. b and c share a date, so
 * c (higher id) must come first. The blog draft is featured, in Engineering and has the
 * newest date, so it would top every list if drafts leaked.
 */
export async function seedPosts(): Promise<SeededPosts> {
  const ownerId = await seedOwner();

  const [cover, inlineImage] = await Promise.all([
    prisma.media.create({
      data: {
        cloudinaryPublicId: 'portfolio/cover',
        secureUrl: 'https://res.cloudinary.com/demo/image/upload/cover.webp',
        width: 2100,
        height: 900,
        format: 'webp',
        bytes: 150_000,
        altText: 'Desk with a laptop',
      },
    }),
    prisma.media.create({
      data: {
        cloudinaryPublicId: 'portfolio/inline',
        secureUrl: 'https://res.cloudinary.com/demo/image/upload/inline.webp',
        width: 1200,
        height: 800,
        format: 'webp',
        bytes: 80_000,
        altText: 'A diagram',
      },
    }),
  ]);

  const engineering = await prisma.category.create({
    data: { name: 'Engineering', section: 'BLOG' },
  });
  const design = await prisma.category.create({ data: { name: 'Design', section: 'BLOG' } });
  const travel = await prisma.category.create({ data: { name: 'Travel', section: 'JOURNAL' } });
  await prisma.category.create({ data: { name: 'Stories', section: 'JOURNAL' } });

  const base = { ownerId, excerpt: 'An excerpt.', readTimeMin: 5 };
  const day = (iso: string): Date => new Date(`${iso}T00:00:00Z`);

  // Created one by one so ids follow this order.
  const posts: Prisma.PostUncheckedCreateInput[] = [
    {
      ...base,
      slug: 'blog-a',
      title: 'Blog A',
      postType: 'BLOG',
      status: 'PUBLISHED',
      publishedAt: day('2026-11-01'),
      isFeatured: true,
      categoryId: engineering.id,
      coverMediaId: cover.id,
    },
    {
      ...base,
      slug: 'blog-b',
      title: 'Blog B',
      postType: 'BLOG',
      status: 'PUBLISHED',
      publishedAt: day('2026-11-10'),
      categoryId: design.id,
    },
    {
      ...base,
      slug: 'blog-c',
      title: 'Blog C',
      postType: 'BLOG',
      status: 'PUBLISHED',
      publishedAt: day('2026-11-10'),
      categoryId: engineering.id,
    },
    {
      ...base,
      slug: 'blog-d',
      title: 'Blog D',
      postType: 'BLOG',
      status: 'PUBLISHED',
      publishedAt: day('2026-10-01'),
      categoryId: engineering.id,
    },
    {
      ...base,
      slug: 'blog-e',
      title: 'Blog E',
      postType: 'BLOG',
      status: 'PUBLISHED',
      publishedAt: day('2026-08-01'),
      categoryId: design.id,
    },
    {
      ...base,
      slug: 'blog-draft',
      title: 'Blog Draft',
      postType: 'BLOG',
      status: 'DRAFT',
      publishedAt: day('2026-12-01'),
      isFeatured: true,
      categoryId: engineering.id,
    },
    {
      ...base,
      slug: 'journal-a',
      title: 'Journal A',
      postType: 'JOURNAL',
      status: 'PUBLISHED',
      publishedAt: day('2026-09-01'),
      location: 'Kyoto, Japan',
      categoryId: travel.id,
    },
    {
      ...base,
      slug: 'journal-draft',
      title: 'Journal Draft',
      postType: 'JOURNAL',
      status: 'DRAFT',
      publishedAt: null,
      categoryId: travel.id,
    },
  ];

  const created: Record<string, number> = {};
  for (const data of posts) {
    const post = await prisma.post.create({ data, select: { id: true, slug: true } });
    created[post.slug] = post.id;
  }

  // Inserted out of position order: 2, 0, 1, 3.
  await prisma.postBlock.createMany({
    data: [
      {
        postId: created['blog-a']!,
        position: 2,
        blockType: 'IMAGE',
        mediaId: inlineImage.id,
        content: 'A caption',
      },
      { postId: created['blog-a']!, position: 0, blockType: 'P', content: 'Intro paragraph.' },
      { postId: created['blog-a']!, position: 1, blockType: 'H2', content: 'A heading' },
      { postId: created['blog-a']!, position: 3, blockType: 'PRE', content: 'const x = 1;' },
    ],
  });

  return {
    publishedNewestFirst: ['blog-c', 'blog-b', 'blog-a', 'blog-d', 'journal-a', 'blog-e'],
    draftBlogSlug: 'blog-draft',
    draftJournalSlug: 'journal-draft',
    postWithBlocksSlug: 'blog-a',
    journalSlug: 'journal-a',
  };
}
