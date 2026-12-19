// Demo content for local development: a site owner with a full profile, categories, and
// published (plus one draft) blog and journal posts. Run with `npm run db:seed -w server`.
//
// It refuses to run if a site owner already exists, so it never mixes with real content.
// To start over: `npx prisma migrate reset` (drops all data, re-applies migrations, then seeds).
//
// The owner gets no usable password: `passwordHash` is a placeholder that can never verify,
// so nobody can log in to the admin with seeded data.
import { prisma } from '../src/lib/prisma.js';
import type { BlockType } from '../src/generated/prisma/client.js';

type Block = { type: Exclude<BlockType, 'IMAGE'>; content: string };

const p = (content: string): Block => ({ type: 'P', content });
const h2 = (content: string): Block => ({ type: 'H2', content });
const pre = (content: string): Block => ({ type: 'PRE', content });
const quote = (content: string): Block => ({ type: 'QUOTE', content });
const md = (content: string): Block => ({ type: 'MD', content });

async function main() {
  if ((await prisma.siteOwner.count()) > 0) {
    console.log(
      'A site owner already exists: seed skipped. Use `npx prisma migrate reset` to start over.',
    );
    return;
  }

  await prisma.$transaction(async (tx) => {
    const owner = await tx.siteOwner.create({
      data: {
        name: 'Alex Morgan',
        initials: 'AM',
        role: 'Full-stack developer',
        tagline: 'I build calm, fast web apps and write about what I learn along the way.',
        intro:
          'I work across the stack with React, Node and Postgres. When I am not coding, I am usually travelling with a camera or writing in my journal.',
        quote: 'Make it work, make it right, make it fast.',
        email: 'hello@example.com',
        latestTrip: 'Kyoto, Japan',
        passwordHash: '!seed-no-login',
        socialLinks: {
          create: [
            { platform: 'github', handleOrUrl: 'alexmorgan', sortOrder: 0 },
            { platform: 'linkedin', handleOrUrl: 'alex-morgan', sortOrder: 1 },
            { platform: 'mail', handleOrUrl: 'hello@example.com', sortOrder: 2 },
            { platform: 'at-sign', handleOrUrl: '@alexwrites', sortOrder: 3 },
          ],
        },
        profileFacts: {
          create: [
            { icon: 'map-pin', label: 'Based in', value: 'Dhaka, Bangladesh', sortOrder: 0 },
            { icon: 'briefcase', label: 'Experience', value: '6 years', sortOrder: 1 },
            { icon: 'coffee', label: 'Fuelled by', value: 'Cardamom tea', sortOrder: 2 },
          ],
        },
        storyParagraphs: {
          create: [
            {
              position: 0,
              content: 'I wrote my first web page at fourteen and never really stopped.',
            },
            {
              position: 1,
              content:
                'Today I build products end to end, from the database schema to the last pixel.',
            },
          ],
        },
        skills: {
          create: [
            { name: 'React', icon: 'atom', tone: 'BLUE', sortOrder: 0 },
            { name: 'TypeScript', icon: 'code', tone: 'SKY', sortOrder: 1 },
            { name: 'Node.js', icon: 'server', tone: 'STEEL', sortOrder: 2 },
            { name: 'Postgres', icon: 'database', tone: 'BLUE', sortOrder: 3 },
            { name: 'UI design', icon: 'palette', tone: 'SKY', sortOrder: 4 },
          ],
        },
        projects: {
          create: [
            {
              name: 'Bazaar',
              projectType: 'E-commerce',
              color: '#3E5BA9',
              url: 'https://example.com/bazaar',
              sortOrder: 0,
            },
            { name: 'Inkwell', projectType: 'Blog CMS', color: '#526A91', sortOrder: 1 },
            {
              name: 'Tidy',
              projectType: 'Mobile app',
              color: '#8FA8E0',
              url: 'https://example.com/tidy',
              sortOrder: 2,
            },
          ],
        },
        experiences: {
          create: [
            {
              role: 'Senior Engineer',
              organization: 'Northwind Labs',
              startYear: 2023,
              endYear: null,
              isCurrent: true,
              description: 'Leads the web platform team and the design system.',
            },
            {
              role: 'Full-stack Developer',
              organization: 'Brightside Studio',
              startYear: 2020,
              endYear: 2023,
              isCurrent: false,
              description: 'Built client products with React, Express and Postgres.',
            },
            {
              role: 'Junior Developer',
              organization: 'Pixel & Co',
              startYear: 2019,
              endYear: 2020,
              isCurrent: false,
            },
          ],
        },
        services: {
          create: [
            { label: 'Web apps', icon: 'layout', tone: 'SKY', sortOrder: 0 },
            { label: 'APIs', icon: 'server', tone: 'BLUE', sortOrder: 1 },
            { label: 'UI design', icon: 'pen-tool', tone: 'STEEL', sortOrder: 2 },
          ],
        },
      },
    });

    const [engineering, design, travel, daily, stories] = await Promise.all([
      tx.category.create({ data: { name: 'Engineering', section: 'BLOG' } }),
      tx.category.create({ data: { name: 'Design', section: 'BLOG' } }),
      tx.category.create({ data: { name: 'Travel', section: 'JOURNAL' } }),
      tx.category.create({ data: { name: 'Daily life', section: 'JOURNAL' } }),
      tx.category.create({ data: { name: 'Stories', section: 'JOURNAL' } }),
    ]);

    const posts: Array<{
      slug: string;
      title: string;
      excerpt: string;
      postType: 'BLOG' | 'JOURNAL';
      categoryId: number;
      publishedAt: string | null;
      readTimeMin: number;
      isFeatured?: boolean;
      location?: string;
      blocks: Block[];
    }> = [
      {
        slug: 'shipping-a-portfolio-with-pern',
        title: 'Shipping a portfolio with the PERN stack',
        excerpt:
          'How I planned, built and tested this site with Postgres, Express, React and Node.',
        postType: 'BLOG',
        categoryId: engineering.id,
        publishedAt: '2026-11-28',
        readTimeMin: 8,
        isFeatured: true,
        blocks: [
          p('Every developer should build their own corner of the web at least once.'),
          h2('Start with the data'),
          p('I designed the schema first, with constraints in the database rather than in code.'),
          pre(
            'ALTER TABLE post\n  ADD CONSTRAINT post_read_time_positive CHECK (read_time_min > 0);',
          ),
          quote('A constraint in the database is a test that never stops running.'),
          md(
            'What the stack ended up as:\n\n- **React 19** and Vite on the client\n- Express 5 and Prisma 7 on the server\n- Postgres with hand-written `CHECK` constraints\n\n| Layer | Tool |\n| --- | --- |\n| Styles | Tailwind CSS 4 |\n| Forms | react-hook-form + Zod |',
          ),
        ],
      },
      {
        slug: 'designing-with-tokens',
        title: 'Designing with tokens in Tailwind v4',
        excerpt: 'Moving a design system from a JavaScript config into CSS with @theme.',
        postType: 'BLOG',
        categoryId: design.id,
        publishedAt: '2026-11-12',
        readTimeMin: 6,
        isFeatured: true,
        blocks: [
          p('Tailwind v4 moves configuration into CSS, which makes tokens feel native.'),
          h2('One source of truth'),
          p('Every colour, radius and shadow lives in a single @theme block.'),
        ],
      },
      {
        slug: 'testing-against-a-real-database',
        title: 'Why my tests use a real database',
        excerpt: 'Mocks lied to me once too often. Here is the setup that replaced them.',
        postType: 'BLOG',
        categoryId: engineering.id,
        publishedAt: '2026-10-30',
        readTimeMin: 7,
        isFeatured: true,
        blocks: [
          p('A separate test database catches the bugs that mocks hide.'),
          h2('Truncate, then seed'),
          p('Each test starts from an empty database and creates exactly what it needs.'),
        ],
      },
      {
        slug: 'accessible-carousels',
        title: 'Building an accessible carousel',
        excerpt: 'Keyboard support, reduced motion and the inert attribute.',
        postType: 'BLOG',
        categoryId: design.id,
        publishedAt: '2026-10-05',
        readTimeMin: 5,
        blocks: [p('Carousels are hard to get right. These are the rules I follow.')],
      },
      {
        slug: 'a-week-in-kyoto',
        title: 'A week in Kyoto',
        excerpt: 'Temples at dawn, quiet alleys and far too much matcha.',
        postType: 'JOURNAL',
        categoryId: travel.id,
        publishedAt: '2026-11-20',
        readTimeMin: 6,
        location: 'Kyoto, Japan',
        blocks: [
          p('I arrived in Kyoto on a grey morning with nothing planned.'),
          quote('The best days are the ones you do not plan.'),
        ],
      },
      {
        slug: 'slow-mornings',
        title: 'Slow mornings',
        excerpt: 'What changed when I stopped checking my phone before breakfast.',
        postType: 'JOURNAL',
        categoryId: daily.id,
        publishedAt: '2026-11-02',
        readTimeMin: 4,
        blocks: [p('For a month, the first hour of the day belonged to tea and a notebook.')],
      },
      {
        slug: 'the-lighthouse-keeper',
        title: 'The lighthouse keeper',
        excerpt: 'A short story about light, distance and staying put.',
        postType: 'JOURNAL',
        categoryId: stories.id,
        publishedAt: '2026-10-18',
        readTimeMin: 9,
        location: "Cox's Bazar, Bangladesh",
        blocks: [p('The lamp had not failed in forty years, and neither had she.')],
      },
      {
        slug: 'monsoon-in-sylhet',
        title: 'Monsoon in Sylhet',
        excerpt: 'Tea gardens under heavy skies.',
        postType: 'JOURNAL',
        categoryId: travel.id,
        publishedAt: '2026-08-14',
        readTimeMin: 5,
        location: 'Sylhet, Bangladesh',
        blocks: [p('The rain arrived exactly when the guidebook said it would.')],
      },
      {
        slug: 'draft-notes-on-burnout',
        title: 'Notes on burnout (draft)',
        excerpt: 'Not ready yet. This draft must never appear on the public site.',
        postType: 'JOURNAL',
        categoryId: daily.id,
        publishedAt: null,
        readTimeMin: 3,
        blocks: [p('Draft.')],
      },
    ];

    for (const post of posts) {
      await tx.post.create({
        data: {
          ownerId: owner.id,
          categoryId: post.categoryId,
          slug: post.slug,
          postType: post.postType,
          status: post.publishedAt ? 'PUBLISHED' : 'DRAFT',
          title: post.title,
          excerpt: post.excerpt,
          publishedAt: post.publishedAt ? new Date(`${post.publishedAt}T00:00:00Z`) : null,
          readTimeMin: post.readTimeMin,
          isFeatured: post.isFeatured ?? false,
          location: post.location ?? null,
          blocks: {
            create: post.blocks.map((block, position) => ({
              position,
              blockType: block.type,
              content: block.content,
            })),
          },
        },
      });
    }
  });

  console.log('Seeded: 1 owner, 5 categories, 9 posts (8 published, 1 draft).');
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
