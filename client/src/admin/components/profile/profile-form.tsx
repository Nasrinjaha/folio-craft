import { zodResolver } from '@hookform/resolvers/zod';
import { ImagePlus, X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { profileFieldsSchema } from '@my-portfolio/shared';
import type {
  AdminMediaRef,
  AdminProfile,
  ProfileFormValues,
  UpdateProfileInput,
} from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import { Input } from '@/components/forms/input';

import { applyServerErrors } from '../../hooks/use-admin-posts';
import { useUpdateProfile } from '../../hooks/use-admin-profile';
import { useUnsavedChanges } from '../../hooks/use-unsaved-changes';
import { toMediaRef } from '../../lib/post-form';
import { ConfirmDialog } from '../confirm-dialog';
import { MediaPicker } from '../media/media-picker';
import { errorClass, labelClass } from '../posts/field-styles';

type ProfileOutput = z.infer<typeof profileFieldsSchema>;

function toFormValues(profile: AdminProfile): ProfileFormValues {
  return {
    name: profile.name,
    initials: profile.initials,
    role: profile.role,
    tagline: profile.tagline,
    intro: profile.intro,
    quote: profile.quote ?? '',
    email: profile.email,
    latestTrip: profile.latestTrip ?? '',
    resumeUrl: profile.resumeUrl ?? '',
    photoMediaId: profile.photo?.id ?? null,
  };
}

export interface ProfileFormProps {
  profile: AdminProfile;
}

/** The profile fields and photo. Save sends only the fields that changed. */
export function ProfileForm({ profile }: ProfileFormProps) {
  const update = useUpdateProfile();
  const form = useForm<ProfileFormValues, unknown, ProfileOutput>({
    resolver: zodResolver(profileFieldsSchema),
    defaultValues: toFormValues(profile),
  });
  const [photo, setPhoto] = useState<AdminMediaRef | null>(profile.photo);
  const [picking, setPicking] = useState(false);
  const { blocker } = useUnsavedChanges(form.formState.isDirty);
  const { errors, dirtyFields, isDirty } = form.formState;

  function choosePhoto(next: AdminMediaRef | null) {
    setPhoto(next);
    form.setValue('photoMediaId', next?.id ?? null, { shouldDirty: true });
  }

  const onSubmit = form.handleSubmit((values) => {
    const changed: UpdateProfileInput = {};
    for (const key of Object.keys(values) as (keyof ProfileOutput)[]) {
      if (dirtyFields[key]) Object.assign(changed, { [key]: values[key] });
    }
    if (Object.keys(changed).length === 0) return;
    update.mutate(changed, {
      onSuccess: (saved) => {
        setPhoto(saved.photo);
        form.reset(toFormValues(saved));
      },
      onError: (error) => applyServerErrors(error, form.setError),
    });
  });

  return (
    <section
      aria-labelledby="profile-heading"
      className="flex flex-col gap-5 rounded-2xl border border-subtle bg-white p-5 shadow-sm"
    >
      <div className="flex flex-col gap-1">
        <h2 id="profile-heading" className="text-[17px] font-bold text-ink-900">
          Profile
        </h2>
        <p className="text-[13px] text-ink-500">
          Your name, intro and contact details across the site.
        </p>
      </div>

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <span className={labelClass}>Photo</span>
          <div className="flex flex-wrap items-center gap-4">
            {photo ? (
              <img
                src={photo.secureUrl}
                alt={photo.altText}
                className="size-24 rounded-full border border-subtle object-cover"
              />
            ) : (
              <div className="grid size-24 place-items-center rounded-full border border-dashed border-default text-[13px] text-ink-500">
                No photo
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                iconLeft={ImagePlus}
                onClick={() => setPicking(true)}
              >
                {photo ? 'Change photo' : 'Choose photo'}
              </Button>
              {photo ? (
                <Button variant="ghost" size="sm" iconLeft={X} onClick={() => choosePhoto(null)}>
                  Remove photo
                </Button>
              ) : null}
            </div>
          </div>
          {errors.photoMediaId?.message ? (
            <p className={errorClass}>{errors.photoMediaId.message}</p>
          ) : null}
        </div>

        <div className="grid gap-5 md:grid-cols-[1fr_140px]">
          <Input
            label="Name"
            maxLength={80}
            autoComplete="off"
            error={errors.name?.message}
            {...form.register('name')}
          />
          <Input
            label="Initials"
            maxLength={4}
            autoComplete="off"
            hint="Shown when there's no photo."
            error={errors.initials?.message}
            {...form.register('initials')}
          />
        </div>
        <Input
          label="Role"
          maxLength={80}
          autoComplete="off"
          error={errors.role?.message}
          {...form.register('role')}
        />
        <Input
          label="Tagline"
          maxLength={160}
          autoComplete="off"
          error={errors.tagline?.message}
          {...form.register('tagline')}
        />
        <Input
          multiline
          rows={4}
          label="Intro"
          maxLength={600}
          error={errors.intro?.message}
          {...form.register('intro')}
        />
        <Input
          multiline
          rows={2}
          label="Quote (optional)"
          maxLength={300}
          error={errors.quote?.message}
          {...form.register('quote')}
        />
        <div className="grid gap-5 md:grid-cols-2">
          <Input
            label="Email"
            type="email"
            maxLength={254}
            autoComplete="off"
            hint="Your public contact address. Login doesn't use it."
            error={errors.email?.message}
            {...form.register('email')}
          />
          <Input
            label="Latest trip (optional)"
            maxLength={120}
            autoComplete="off"
            error={errors.latestTrip?.message}
            {...form.register('latestTrip')}
          />
        </div>
        <Input
          label="Résumé link (optional)"
          maxLength={2000}
          autoComplete="off"
          hint="https://…"
          error={errors.resumeUrl?.message}
          {...form.register('resumeUrl')}
        />

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="sm" disabled={!isDirty || update.isPending}>
            {update.isPending ? 'Saving…' : 'Save profile'}
          </Button>
          {isDirty ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={update.isPending}
              onClick={() => {
                setPhoto(profile.photo);
                form.reset(toFormValues(profile));
              }}
            >
              Discard changes
            </Button>
          ) : null}
        </div>
      </form>

      <MediaPicker
        open={picking}
        onOpenChange={setPicking}
        title="Choose a profile photo"
        onSelect={(item) => {
          choosePhoto(toMediaRef(item));
          setPicking(false);
        }}
      />

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => {
          if (!open && blocker.state === 'blocked') blocker.reset();
        }}
        title="Leave without saving?"
        confirmLabel="Leave"
        onConfirm={() => blocker.proceed?.()}
        description={<p>Your profile changes haven&apos;t been saved and will be lost.</p>}
      />
    </section>
  );
}
