import { Button } from '@/components/core/button';

export interface AdminPlaceholderPageProps {
  title: string;
  description: string;
  /** Shown as a link button under the card, e.g. back to the dashboard. */
  action?: { label: string; href: string };
}

/** A page that isn't built yet: its title and what it will hold. */
export function AdminPlaceholderPage({ title, description, action }: AdminPlaceholderPageProps) {
  return (
    <div className="flex max-w-[720px] flex-col gap-6">
      <title>{`${title} · Admin`}</title>
      <h1 className="text-h3 font-bold tracking-snug text-ink-900">{title}</h1>
      <div className="flex flex-col gap-1 rounded-xl border border-dashed border-default bg-white p-8">
        <p className="font-semibold text-ink-900">Coming soon</p>
        <p className="text-sm text-ink-500">{description}</p>
      </div>
      {action ? (
        <div>
          <Button href={action.href} variant="secondary" size="sm">
            {action.label}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
