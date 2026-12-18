import type { PublicProfile } from '@my-portfolio/shared';

import { SectionTitle } from '@/components/content/section-title';

export interface MyStoryProps {
  profile: Pick<PublicProfile, 'name' | 'storyParagraphs' | 'quote'>;
}

/**
 * "My story": the owner's paragraphs in a reading column, then the quote.
 * Renders nothing without paragraphs or a quote. Provisional (docs/ui.md#pages): the quote figure.
 */
export function MyStory({ profile }: MyStoryProps) {
  const paragraphs = profile.storyParagraphs.filter((item) => item.content.trim() !== '');
  const quote = profile.quote?.trim() || null;
  if (paragraphs.length === 0 && !quote) return null;

  return (
    <section className="flex flex-col gap-8">
      <SectionTitle eyebrow="My story" before="A little" accent="about me" size="h2" />
      <div className="flex max-w-[680px] flex-col gap-5">
        {paragraphs.map((item) => (
          <p key={item.id} className="text-[17px] leading-[1.7] text-ink-700">
            {item.content}
          </p>
        ))}
      </div>
      {quote ? (
        <figure className="flex max-w-[680px] flex-col gap-3 rounded-xl border-l-4 border-primary-400 bg-lavender-100 px-8 py-6">
          <blockquote className="text-[20px] leading-[1.5] font-semibold tracking-snug text-ink-900">
            “{quote}”
          </blockquote>
          {profile.name ? (
            <figcaption className="text-sm text-ink-500">— {profile.name}</figcaption>
          ) : null}
        </figure>
      ) : null}
    </section>
  );
}
