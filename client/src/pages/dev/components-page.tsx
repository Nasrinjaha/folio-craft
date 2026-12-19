// Dev-only gallery of every design-system component and variant (docs/ui.md#dev-component-gallery).
// Loaded from main.tsx only in dev builds, so it never ships.
import {
  BookOpen,
  Code2,
  Compass,
  Layers,
  Mail,
  Palette,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';

import { BlogCard } from '@/components/blog/blog-card';
import { FeaturedCarousel } from '@/components/blog/featured-carousel';
import type { FeaturedPost } from '@/components/blog/featured-carousel';
import { StoryCard } from '@/components/blog/story-card';
import { BentoCard } from '@/components/content/bento-card';
import { ErrorState } from '@/components/content/error-state';
import type { BentoTone } from '@/components/content/bento-card';
import { SectionTitle } from '@/components/content/section-title';
import { SkillTile } from '@/components/content/skill-tile';
import { TimelineItem } from '@/components/content/timeline-item';
import { Badge } from '@/components/core/badge';
import type { BadgeTone } from '@/components/core/badge';
import { Button } from '@/components/core/button';
import type { ButtonSize, ButtonVariant } from '@/components/core/button';
import { FilterPill, FilterPillGroup } from '@/components/core/filter-pill';
import { Icon } from '@/components/core/icon';
import { IconButton } from '@/components/core/icon-button';
import type { IconButtonVariant } from '@/components/core/icon-button';
import { Input } from '@/components/forms/input';
import { MarkdownBlock } from '@/components/post/markdown-block';
import {
  CardSkeleton,
  CarouselSkeleton,
  HeroSkeleton,
  StoryGridSkeleton,
} from '@/components/home/home-skeletons';
import { NewsletterForm } from '@/components/forms/newsletter-form';

const BUTTON_VARIANTS: ButtonVariant[] = ['primary', 'dark', 'soft', 'secondary', 'ghost'];
const BUTTON_SIZES: ButtonSize[] = ['sm', 'md', 'lg'];
const ICON_BUTTON_VARIANTS: IconButtonVariant[] = ['outline', 'primary', 'solid', 'soft', 'glass'];
const BADGE_TONES: BadgeTone[] = ['sky', 'blue', 'steel', 'ink', 'glass', 'outline'];
const BENTO_TONES: BentoTone[] = ['white', 'sky', 'blue', 'steel', 'wash', 'ink'];
const CATEGORIES = [
  { name: 'All', count: undefined },
  { name: 'Engineering', count: 12 },
  { name: 'Design', count: 4 },
  { name: 'Notes', count: 0 },
];

const FEATURED: FeaturedPost[] = [
  {
    slug: 'shipping-a-portfolio',
    title: 'Shipping a portfolio in a weekend',
    excerpt: 'What I learned building this site with React, Express and Postgres.',
    category: 'Engineering',
    date: 'Nov 20, 2026',
  },
  {
    slug: 'designing-with-tokens',
    title: 'Designing with tokens, not pixels',
    excerpt: 'How a small set of colour and spacing tokens keeps every page consistent.',
    category: 'Design',
    date: 'Nov 10, 2026',
  },
  {
    slug: 'notes-on-testing',
    title: 'Notes on testing against a real database',
    excerpt: 'Why the API tests run against Postgres instead of mocks.',
    category: 'Engineering',
    date: 'Oct 1, 2026',
  },
];

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

const succeed = async () => {
  await wait(400);
};
const fail = async () => {
  await wait(400);
  throw new Error('Too many requests, try again later');
};
const slow = async () => {
  await wait(2000);
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-default pt-8">
      <h2 className="font-mono text-xs tracking-wide text-ink-500 uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>;
}

function Dark({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-6 rounded-xl bg-dark p-8">{children}</div>;
}

// Covers every element the Markdown renderer styles; the unsafe link and the image must not render.
const MARKDOWN_SAMPLE = [
  '### A small heading',
  'Text with **bold**, *italic*, `inline code`, a [safe link](https://example.com) and an [unsafe one](javascript:alert(1)).',
  '- First item\n- Second item with **bold**\n  1. Nested ordered\n  2. Another',
  '| Layer | Tool |\n| --- | --- |\n| Client | React 19 |\n| Server | Express 5 |',
  '```ts\nconst answer = 42;\n```',
  '> A quote inside Markdown.',
  '![never shown](https://example.com/x.png)',
  '<script>alert(1)</script>',
].join('\n\n');

export default function ComponentsPage() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [lastOpened, setLastOpened] = useState<string | null>(null);

  return (
    <main className="mx-auto flex max-w-container flex-col gap-12 px-6 py-section">
      <SectionTitle
        as="h1"
        size="display"
        eyebrow="Dev only"
        before="Design-system"
        accent="components"
        description="Every component, variant, size, tone and state, for visual checks against the design. This page is not in production builds."
      />

      <Section title="Button: variants × sizes">
        {BUTTON_SIZES.map((size) => (
          <Row key={size}>
            {BUTTON_VARIANTS.map((variant) => (
              <Button key={variant} variant={variant} size={size}>
                {variant} {size}
              </Button>
            ))}
          </Row>
        ))}
        <Row>
          <Button arrow>Read the blog</Button>
          <Button variant="secondary" iconLeft={Search}>
            Search
          </Button>
          <Button variant="soft" iconRight={Sparkles}>
            Icon right
          </Button>
          <Button disabled>Disabled</Button>
        </Row>
        <div className="max-w-sm">
          <Button fullWidth variant="dark" arrow>
            Full width
          </Button>
        </div>
      </Section>

      <Section title="IconButton: variants × sizes">
        <Row>
          {ICON_BUTTON_VARIANTS.map((variant) => (
            <IconButton key={variant} icon={Plus} label={`Add (${variant})`} variant={variant} />
          ))}
          <IconButton icon={Plus} label="Disabled" disabled />
        </Row>
        <Row>
          {([32, 40, 48, 56] as const).map((size) => (
            <IconButton key={size} icon={Search} label={`Search ${size}px`} size={size} />
          ))}
        </Row>
      </Section>

      <Section title="Badge: tones × sizes">
        {(['sm', 'md'] as const).map((size) => (
          <Row key={size}>
            {BADGE_TONES.map((tone) => (
              <Badge key={tone} tone={tone} size={size}>
                {tone}
              </Badge>
            ))}
          </Row>
        ))}
      </Section>

      <Section title="FilterPill">
        <FilterPillGroup label="Filter by category">
          {CATEGORIES.map((category) => (
            <FilterPill
              key={category.name}
              active={activeCategory === category.name}
              count={category.count}
              onClick={() => setActiveCategory(category.name)}
            >
              {category.name}
            </FilterPill>
          ))}
        </FilterPillGroup>
      </Section>

      <Section title="Icon">
        <Row>
          {[BookOpen, Code2, Compass, Layers, Palette].map((icon, i) => (
            <Icon key={i} icon={icon} />
          ))}
          <Icon icon={Sparkles} size={32} className="text-primary-400" />
        </Row>
      </Section>

      <Section title="SectionTitle: sizes, align, inverse">
        {(['hero', 'display', 'h1', 'h2', 'h3'] as const).map((size) => (
          <SectionTitle key={size} size={size} before="Size" accent={size} after="title" />
        ))}
        <SectionTitle
          align="center"
          eyebrow="Writing"
          before="Notes from"
          accent="the workshop"
          description="Centred, with an eyebrow and a description."
        />
        <Dark>
          <SectionTitle
            inverse
            eyebrow="Inverse"
            before="On a"
            accent="dark"
            after="surface"
            description="Inverse colours: white heading, lavender accent with no band."
          />
        </Dark>
      </Section>

      <Section title="BentoCard: tones">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
          {BENTO_TONES.map((tone) => (
            <BentoCard key={tone} title={`Tone ${tone}`} tone={tone} icon={Layers}>
              <p className="text-sm">Bento content sits here.</p>
            </BentoCard>
          ))}
          <BentoCard
            title="With action"
            interactive
            action={<IconButton icon={Plus} label="Add item" variant="soft" size={32} />}
          >
            <p className="text-sm">Interactive: lifts on hover.</p>
          </BentoCard>
        </div>
      </Section>

      <Section title="SkillTile">
        <Row>
          <SkillTile icon={Code2} label="TypeScript" tone="sky" />
          <SkillTile icon={Layers} label="React" tone="blue" />
          <SkillTile icon={Compass} label="Postgres" tone="steel" />
          <SkillTile icon={Palette} label="Figma" tone="white" />
        </Row>
      </Section>

      <Section title="TimelineItem">
        <ol className="max-w-xl">
          <TimelineItem
            role="Senior Engineer"
            org="Acme"
            dates="2023 — Present"
            description="Leads the web platform team."
            current
          />
          <TimelineItem
            role="Engineer"
            org="Globex"
            dates="2020 — 2023"
            description="Built the design system."
          />
          <TimelineItem role="Intern" org="Initech" dates="2019" last />
        </ol>
      </Section>

      <Section title="BlogCard and StoryCard (fallback fills)">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
          {[0, 1, 2].map((tone) => (
            <BlogCard
              key={tone}
              title={`A technical post with fallback fill ${tone}`}
              excerpt="An excerpt that runs long enough to show the two-line clamp working on the card in this gallery."
              date="Nov 20, 2026"
              category="Engineering"
              readTime="6 min read"
              tone={tone}
              href="#"
            />
          ))}
          {[0, 1, 2].map((tone) => (
            <StoryCard
              key={tone}
              title={`A journal story, gradient ${tone}`}
              excerpt="An excerpt that runs long enough to show the two-line clamp working on the story card."
              date="Sep 1, 2026"
              kind="Travel"
              location={tone === 2 ? null : 'Kyoto, Japan'}
              readTime="4 min read"
              tone={tone}
              href="#"
            />
          ))}
        </div>
      </Section>

      <Section title="FeaturedCarousel">
        <FeaturedCarousel posts={FEATURED} onOpen={setLastOpened} />
        <p className="text-sm text-ink-500">Last opened: {lastOpened ?? 'none'}</p>
        <FeaturedCarousel posts={FEATURED.slice(0, 1)} onOpen={setLastOpened} label="One post" />
      </Section>

      <Section title="Input">
        <div className="grid max-w-xl gap-6">
          <Input label="Name" placeholder="Ada Lovelace" hint="As it should appear on the site." />
          <Input label="Email" type="email" icon={Mail} placeholder="you@example.com" />
          <Input
            label="Slug"
            defaultValue="Bad Slug"
            error="Use lowercase letters, numbers and dashes"
          />
          <Input label="Message" multiline placeholder="Write something…" />
        </div>
      </Section>

      <Section title="NewsletterForm: succeeds, fails, slow, inverse">
        <div className="grid gap-6">
          <NewsletterForm label="Succeeds after 0.4s" source="BLOG" onSubmit={succeed} />
          <NewsletterForm label="Fails with the API's 429 message" source="POST" onSubmit={fail} />
          <NewsletterForm label="Takes 2s (loading state)" source="ABOUT" onSubmit={slow} />
          <Dark>
            <NewsletterForm label="Inverse, fails" inverse source="ABOUT" onSubmit={fail} />
          </Dark>
        </div>
      </Section>

      <Section title="ErrorState (provisional)">
        <ErrorState
          size="page"
          title="We couldn't load this page"
          message="Something went wrong on our side, or the connection dropped. Please try again."
          onRetry={() => {}}
        />
        <ErrorState title="Couldn't load the journal" onRetry={() => {}} />
      </Section>

      <Section title="Home skeletons (provisional)">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] gap-6">
          <HeroSkeleton />
          <CardSkeleton />
          <CardSkeleton lines={5} />
          <CarouselSkeleton />
        </div>
        <StoryGridSkeleton />
      </Section>

      <Section title="MarkdownBlock (provisional prose)">
        <div className="max-w-[680px]">
          <MarkdownBlock content={MARKDOWN_SAMPLE} />
        </div>
      </Section>
    </main>
  );
}
