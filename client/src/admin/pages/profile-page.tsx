// <admin>/profile (docs/admin.md#profile): the profile fields, then one section per profile list.
import { ErrorState } from '@/components/content/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { focusRing } from '@/lib/focus';
import { cn } from '@/lib/utils';

import { ListSection } from '../components/profile/list-section';
import { ProfileForm } from '../components/profile/profile-form';
import { useAdminProfile } from '../hooks/use-admin-profile';
import { PROFILE_LIST_ORDER, PROFILE_LIST_UI } from '../lib/profile-lists';

export function ProfilePage() {
  const profile = useAdminProfile();

  return (
    <div className="flex max-w-[880px] flex-col gap-6">
      <title>Profile · Admin</title>
      <div className="flex flex-col gap-1">
        <h1 className="text-h3 font-bold tracking-snug text-ink-900">Profile</h1>
        <p className="text-sm text-ink-500">
          Everything about you on the site. Each list saves as soon as you add, edit, delete or
          reorder an item.
        </p>
      </div>

      <nav aria-label="Profile sections" className="flex flex-wrap gap-2">
        {PROFILE_LIST_ORDER.map((name) => (
          <a
            key={name}
            href={`#${name}`}
            className={cn(
              'rounded-full border border-subtle bg-white px-3 py-1.5 text-[13px] font-semibold text-ink-700 hover:bg-ink-50',
              focusRing,
            )}
          >
            {PROFILE_LIST_UI[name].title}
          </a>
        ))}
      </nav>

      {profile.data ? (
        // Keyed by id so a reload of another owner's data (never expected) starts a fresh form.
        <ProfileForm key={profile.data.id} profile={profile.data} />
      ) : profile.isError ? (
        <ErrorState title="Couldn't load your profile" onRetry={() => void profile.refetch()} />
      ) : (
        <Skeleton className="h-[640px] rounded-2xl bg-ink-100" aria-label="Loading profile" />
      )}

      {/* Written out, not mapped, so each section keeps its own list's types. */}
      <ListSection config={PROFILE_LIST_UI['social-links']} />
      <ListSection config={PROFILE_LIST_UI.facts} />
      <ListSection config={PROFILE_LIST_UI['story-paragraphs']} />
      <ListSection config={PROFILE_LIST_UI.skills} />
      <ListSection config={PROFILE_LIST_UI.projects} />
      <ListSection config={PROFILE_LIST_UI.experiences} />
      <ListSection config={PROFILE_LIST_UI.services} />
    </div>
  );
}
