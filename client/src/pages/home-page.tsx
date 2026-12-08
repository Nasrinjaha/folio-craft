// Home (/): hero, bento tiles, featured posts and the latest journal stories (docs/ui.md#pages).
import { ErrorState } from '@/components/content/error-state';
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
import { ProjectsCard } from '@/components/home/projects-card';
import { ServicesCard } from '@/components/home/services-card';
import { SkillsCard } from '@/components/home/skills-card';
import { usePosts, useProfile } from '@/hooks/queries';

const FEATURED = { featured: true } as const;
const JOURNAL = { type: 'JOURNAL', limit: 3 } as const;

const DEFAULT_TITLE = 'Portfolio';
const DEFAULT_DESCRIPTION = 'Writing, projects and photos.';

export default function HomePage() {
  // All three requests start on the first render, in parallel.
  const profile = useProfile();
  const featured = usePosts(FEATURED);
  const journal = usePosts(JOURNAL);

  const owner = profile.data;
  const title = owner ? `${owner.name} — ${owner.role}` : DEFAULT_TITLE;
  const description = owner?.tagline ?? DEFAULT_DESCRIPTION;

  return (
    <main className="mx-auto w-full max-w-container animate-fade-up px-6 py-section">
      <title>{title}</title>
      <meta name="description" content={description} />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] gap-6">
        {profile.isPending ? (
          <>
            <HeroSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </>
        ) : profile.isError ? (
          <div className="col-span-full">
            <ErrorState
              size="page"
              title={
                profile.error.code === 'PROFILE_NOT_FOUND'
                  ? "This portfolio isn't set up yet"
                  : "We couldn't load this page"
              }
              message={
                profile.error.code === 'PROFILE_NOT_FOUND'
                  ? 'Check back soon.'
                  : 'Something went wrong on our side, or the connection dropped. Please try again.'
              }
              onRetry={() => void profile.refetch()}
            />
          </div>
        ) : (
          <>
            <HomeHero profile={profile.data} />
            <AboutCard profile={profile.data} />
            {profile.data.skills.length > 0 ? <SkillsCard skills={profile.data.skills} /> : null}
          </>
        )}

        {featured.isPending ? (
          <CarouselSkeleton />
        ) : featured.isError ? (
          <div className="col-span-full">
            <ErrorState
              title="Couldn't load the featured posts"
              onRetry={() => void featured.refetch()}
            />
          </div>
        ) : featured.data.length > 0 ? (
          <FeaturedSection posts={featured.data} />
        ) : null}

        {journal.isPending ? (
          <JournalSection>
            <StoryGridSkeleton />
          </JournalSection>
        ) : journal.isError ? (
          <JournalSection>
            <ErrorState title="Couldn't load the journal" onRetry={() => void journal.refetch()} />
          </JournalSection>
        ) : journal.data.length > 0 ? (
          <JournalSection posts={journal.data} />
        ) : null}

        {profile.isPending ? (
          <>
            <CardSkeleton />
            <CardSkeleton />
          </>
        ) : profile.isSuccess ? (
          <>
            {profile.data.projects.length > 0 ? (
              <ProjectsCard projects={profile.data.projects} />
            ) : null}
            {profile.data.experiences.length > 0 ? (
              <ExperienceCard experiences={profile.data.experiences} />
            ) : null}
            {profile.data.services.length > 0 ? (
              <ServicesCard services={profile.data.services} />
            ) : null}
            <ContactCard email={profile.data.email} />
          </>
        ) : null}
      </div>
    </main>
  );
}
