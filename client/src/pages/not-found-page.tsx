import { Button } from '@/components/core/button';
import { SectionTitle } from '@/components/content/section-title';

/** Shown for any path without a page yet (including /posts/:slug, /blog and /about for now). */
export default function NotFoundPage() {
  return (
    <main className="mx-auto flex w-full max-w-container animate-fade-up flex-col items-start gap-8 px-6 py-section">
      <title>Page not found</title>
      <SectionTitle
        as="h1"
        size="h1"
        eyebrow="404"
        before="Page"
        accent="not found"
        description="This page doesn't exist, or it hasn't been built yet."
      />
      <Button href="/" variant="secondary">
        Back to home
      </Button>
    </main>
  );
}
