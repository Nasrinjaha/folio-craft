import type { SubscribeInput } from '@my-portfolio/shared';

import { SectionTitle } from '@/components/content/section-title';
import { NewsletterForm } from '@/components/forms/newsletter-form';
import { useSubscribe } from '@/hooks/use-subscribe';

export interface NewsletterBandProps {
  /** The page the band is on; sent with the email. */
  source: SubscribeInput['source'];
  before: string;
  accent: string;
  description?: string;
}

/**
 * A dark newsletter band (`bg-dark`, inverse title, inverse NewsletterForm) wired to
 * POST /api/v1/subscribers. Provisional layout (docs/ui.md#pages): the design names the band only.
 */
export function NewsletterBand({ source, before, accent, description }: NewsletterBandProps) {
  const subscribe = useSubscribe();

  return (
    <section className="flex flex-wrap items-end justify-between gap-8 rounded-2xl bg-dark p-[clamp(24px,5vw,56px)]">
      <SectionTitle
        size="h2"
        inverse
        eyebrow="Newsletter"
        before={before}
        accent={accent}
        description={description}
      />
      <NewsletterForm
        inverse
        source={source}
        label="Your email"
        onSubmit={async (input) => {
          await subscribe.mutateAsync(input);
        }}
      />
    </section>
  );
}
