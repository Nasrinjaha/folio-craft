import { SectionTitle } from '@/components/content/section-title';
import { NewsletterForm } from '@/components/forms/newsletter-form';
import { useSubscribe } from '@/hooks/use-subscribe';

/** The Blog list hero (docs/ui.md#pages): dark gradient, inverse title, then the newsletter row. */
export function BlogHero() {
  const subscribe = useSubscribe();

  return (
    <section className="flex flex-col gap-10 rounded-2xl bg-dark p-[clamp(24px,5vw,56px)]">
      <SectionTitle
        as="h1"
        size="display"
        inverse
        eyebrow="Blog"
        before="Explore the"
        accent="blog"
        description="Notes on building for the web: what I tried, what worked and what I'd do differently."
      />
      <NewsletterForm
        inverse
        source="BLOG"
        label="Get new posts by email"
        onSubmit={async (input) => {
          await subscribe.mutateAsync(input);
        }}
      />
    </section>
  );
}
