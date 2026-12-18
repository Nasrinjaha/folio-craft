// Home (/): hero, bento tiles, featured posts and the latest journal stories (docs/ui.md#pages).
// The layout is the same whether or not the API answers: each section shows its skeleton while
// loading, then its data, or fallback text when there is none. Failures add one LoadNotice on top.
import type { PostCard, PublicProfile } from '@my-portfolio/shared';

import { AboutCard } from '@/components/home/about-card';
import { ContactCard } from '@/components/home/contact-card';
import { ExperienceCard } from '@/components/home/experience-card';
import { FeaturedSection } from '@/components/home/featured-section';
import { HomeHero } from '@/components/home/home-hero';
import {
  CardSkeleton,
  CarouselSkeleton,
  HeroSkeleton,
  StoryGridSkeleton,
} from '@/components/home/home-skeletons';
import { JournalSection } from '@/components/home/journal-section';
import { LoadNotice } from '@/components/home/load-notice';
import { ProjectsCard } from '@/components/home/projects-card';
import { ServicesCard } from '@/components/home/services-card';
import { SkillsCard } from '@/components/home/skills-card';
import { usePosts, useProfile } from '@/hooks/queries';

const FEATURED = { featured: true } as const;
const JOURNAL = { type: 'JOURNAL', limit: 3 } as const;

const DEFAULT_TITLE = 'Portfolio';
const DEFAULT_DESCRIPTION = 'Writing, projects and photos.';

/** Stands in for the profile when there is none, so every card still renders (with fallback text). */
const EMPTY_PROFILE: PublicProfile = {
  name: '',
  initials: '',
  role: '',
  tagline: '',
  intro: '',
  quote: null,
  email: '',
  latestTrip: null,
  resumeUrl: null,
  photo: null,
  socialLinks: [],
  facts: [],
  storyParagraphs: [],
  skills: [],
  projects: [],
  experiences: [],
  services: [],
};
const NO_POSTS: PostCard[] = [];

interface QueryState {
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  error: { code: string } | null;
  refetch: () => Promise<unknown>;
}

/**
 * True until a request settles, including a "Try again" after an error: TanStack Query keeps
 * `status: 'error'` while it refetches, so `isPending` alone would miss it.
 */
function isLoading(query: QueryState): boolean {
  return query.isPending || (query.isError && query.isFetching);
}

/** A settled failure worth retrying. A missing profile won't change on retry, so it's just empty. */
function hasFailed(query: QueryState): boolean {
  return query.isError && !query.isFetching && query.error?.code !== 'PROFILE_NOT_FOUND';
}

export default function HomePage() {
  // All three requests start on the first render, in parallel.
  const profile = useProfile();
  const featured = usePosts(FEATURED);
  const journal = usePosts(JOURNAL);

  const profileLoading = isLoading(profile);
  const featuredLoading = isLoading(featured);
  const journalLoading = isLoading(journal);

  const owner = profile.data ?? EMPTY_PROFILE;
  const featuredPosts = featured.data ?? NO_POSTS;
  const journalPosts = journal.data ?? NO_POSTS;

  const failed = [profile, featured, journal].filter(hasFailed);
  const retryFailed = () => {
    for (const query of failed) void query.refetch();
  };

  const title = owner.name ? `${owner.name} — ${owner.role}` : DEFAULT_TITLE;
  const description = owner.tagline || DEFAULT_DESCRIPTION;

  return (
    <main className="mx-auto w-full max-w-container animate-fade-up px-6 py-section">
      <title>{title}</title>
      <meta name="description" content={description} />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] gap-6">
        {failed.length > 0 ? <LoadNotice onRetry={retryFailed} /> : null}

        {profileLoading ? (
          <>
            <HeroSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </>
        ) : (
          <>
            <HomeHero profile={owner} />
            <AboutCard profile={owner} />
            <SkillsCard skills={owner.skills} />
          </>
        )}

        {featuredLoading ? <CarouselSkeleton /> : <FeaturedSection posts={featuredPosts} />}

        {journalLoading ? (
          <JournalSection>
            <StoryGridSkeleton />
          </JournalSection>
        ) : (
          <JournalSection posts={journalPosts} />
        )}

        {profileLoading ? (
          <>
            <CardSkeleton />
            <CardSkeleton />
          </>
        ) : (
          <>
            <ProjectsCard projects={owner.projects} />
            <ExperienceCard experiences={owner.experiences} />
            <ServicesCard services={owner.services} />
            <ContactCard email={owner.email} />
          </>
        )}
      </div>
    </main>
  );
}
