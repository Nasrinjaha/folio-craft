// The fields of each profile list's add / edit dialog. They read the dialog's form through
// useFormContext, so ItemDialog stays the same for every list.
import { ImagePlus, X } from 'lucide-react';
import { useState } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import type { FieldValues } from 'react-hook-form';

import { SOCIAL_PLATFORMS } from '@my-portfolio/shared';
import type { AdminMediaRef, AdminProject, Tone } from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import { Input } from '@/components/forms/input';
import { cn } from '@/lib/utils';

import { toMediaRef } from '../../lib/post-form';
import { PLATFORM_LABEL } from '../../lib/profile-display';
import { MediaPicker } from '../media/media-picker';
import { borderFor, controlClass, errorClass, hintClass, labelClass } from '../posts/field-styles';
import { IconPicker } from './icon-picker';
import { TonePicker } from './tone-picker';

export interface ListFieldsProps<Item> {
  /** The item being edited; undefined when adding. */
  item: Item | undefined;
}

function useFieldError(name: string): string | undefined {
  const { formState } = useFormContext<FieldValues>();
  const error = formState.errors[name];
  return typeof error?.message === 'string' ? error.message : undefined;
}

function TextField({
  name,
  label,
  maxLength,
  multiline = false,
  hint,
}: {
  name: string;
  label: string;
  maxLength: number;
  multiline?: boolean;
  hint?: string;
}) {
  const { register } = useFormContext<FieldValues>();
  const error = useFieldError(name);
  const common = { label, maxLength, error, hint, autoComplete: 'off' };
  return multiline ? (
    <Input multiline rows={4} {...common} {...register(name)} />
  ) : (
    <Input {...common} {...register(name)} />
  );
}

/** A year box: an empty one becomes null, so the schema can say what's missing. */
function YearField({ name, label, disabled }: { name: string; label: string; disabled?: boolean }) {
  const { register } = useFormContext<FieldValues>();
  const error = useFieldError(name);
  return (
    <Input
      label={label}
      inputMode="numeric"
      maxLength={4}
      autoComplete="off"
      disabled={disabled}
      error={error}
      {...register(name, {
        setValueAs: (value: unknown) =>
          value === '' || value === null || value === undefined ? null : Number(value),
      })}
    />
  );
}

function IconField() {
  const { control } = useFormContext<FieldValues>();
  return (
    <Controller
      control={control}
      name="icon"
      render={({ field, fieldState }) => (
        <IconPicker
          label="Icon"
          value={field.value as string | undefined}
          onChange={field.onChange}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}

function ToneField() {
  const { control } = useFormContext<FieldValues>();
  return (
    <Controller
      control={control}
      name="tone"
      render={({ field, fieldState }) => (
        <TonePicker
          value={field.value as Tone | undefined}
          onChange={field.onChange}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}

// ─── One component per list ─────────────────────────────

export function SocialLinkFields() {
  const { register, control } = useFormContext<FieldValues>();
  const platform = useWatch({ control, name: 'platform' }) as string | undefined;
  const error = useFieldError('platform');
  return (
    <>
      <div className="flex flex-col gap-2">
        <label htmlFor="social-platform" className={labelClass}>
          Platform
        </label>
        <select
          id="social-platform"
          className={cn(controlClass, borderFor(error))}
          {...register('platform')}
        >
          {SOCIAL_PLATFORMS.map((value) => (
            <option key={value} value={value}>
              {PLATFORM_LABEL[value]}
            </option>
          ))}
        </select>
        {error ? <p className={errorClass}>{error}</p> : null}
      </div>
      <TextField
        name="handleOrUrl"
        label={platform === 'mail' ? 'Email address' : 'Handle or link'}
        maxLength={200}
        hint={
          platform === 'mail'
            ? 'Shown as a mailto: link.'
            : 'A username (alexmorgan) or a full https:// link.'
        }
      />
    </>
  );
}

export function FactFields() {
  return (
    <>
      <TextField name="label" label="Label" maxLength={40} hint='For example "Based in".' />
      <TextField name="value" label="Value" maxLength={80} />
      <IconField />
    </>
  );
}

export function StoryParagraphFields() {
  return <TextField name="content" label="Paragraph" maxLength={2000} multiline />;
}

export function SkillFields() {
  return (
    <>
      <TextField name="name" label="Name" maxLength={40} />
      <IconField />
      <ToneField />
    </>
  );
}

export function ServiceFields() {
  return (
    <>
      <TextField name="label" label="Label" maxLength={60} />
      <IconField />
      <ToneField />
    </>
  );
}

export function ProjectFields({ item }: ListFieldsProps<AdminProject>) {
  const { register, control, setValue } = useFormContext<FieldValues>();
  const color = useWatch({ control, name: 'color' }) as string | undefined;
  const colorError = useFieldError('color');
  const imageError = useFieldError('imageMediaId');
  const [image, setImage] = useState<AdminMediaRef | null>(item?.image ?? null);
  const [picking, setPicking] = useState(false);
  const validColor = /^#[0-9a-fA-F]{6}$/.test(color ?? '') ? color : '#000000';

  function chooseImage(next: AdminMediaRef | null) {
    setImage(next);
    setValue('imageMediaId', next?.id ?? null, { shouldDirty: true });
  }

  return (
    <>
      <TextField name="name" label="Name" maxLength={80} />
      <TextField
        name="projectType"
        label="Type"
        maxLength={60}
        hint='For example "E-commerce" or "Blog CMS".'
      />
      <div className="flex flex-col gap-2">
        <label htmlFor="project-color" className={labelClass}>
          Colour
        </label>
        <div className="flex items-center gap-3">
          <input
            type="color"
            aria-label="Pick a colour"
            value={validColor}
            onChange={(event) =>
              setValue('color', event.target.value.toUpperCase(), {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            className="h-12 w-14 cursor-pointer rounded-md border border-default bg-white p-1"
          />
          <input
            id="project-color"
            maxLength={7}
            spellCheck={false}
            autoComplete="off"
            className={cn(controlClass, borderFor(colorError), 'font-mono uppercase')}
            {...register('color')}
          />
        </div>
        {colorError ? (
          <p className={errorClass}>{colorError}</p>
        ) : (
          <p className={hintClass}>Shown when the project has no image.</p>
        )}
      </div>
      <TextField name="url" label="Link (optional)" maxLength={2000} hint="https://…" />
      <div className="flex flex-col gap-2">
        <span className={labelClass}>Image (optional)</span>
        {image ? (
          <img
            src={image.secureUrl}
            alt={image.altText}
            className="max-h-40 w-fit rounded-lg border border-subtle object-contain"
          />
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            iconLeft={ImagePlus}
            onClick={() => setPicking(true)}
          >
            {image ? 'Change image' : 'Choose image'}
          </Button>
          {image ? (
            <Button variant="ghost" size="sm" iconLeft={X} onClick={() => chooseImage(null)}>
              Remove image
            </Button>
          ) : null}
        </div>
        {imageError ? <p className={errorClass}>{imageError}</p> : null}
      </div>
      <MediaPicker
        open={picking}
        onOpenChange={setPicking}
        title="Choose a project image"
        onSelect={(selected) => {
          chooseImage(toMediaRef(selected));
          setPicking(false);
        }}
      />
    </>
  );
}

export function ExperienceFields() {
  const { register, control, setValue } = useFormContext<FieldValues>();
  const isCurrent = useWatch({ control, name: 'isCurrent' }) as boolean | undefined;
  return (
    <>
      <TextField name="role" label="Role" maxLength={80} />
      <TextField name="organization" label="Organization" maxLength={80} />
      <label className="inline-flex items-center gap-2 text-sm font-semibold text-ink-700">
        <input
          type="checkbox"
          className="size-4 accent-primary-500"
          {...register('isCurrent', {
            onChange: (event: { target: { checked: boolean } }) => {
              if (event.target.checked) setValue('endYear', null, { shouldDirty: true });
            },
          })}
        />
        I work here now
      </label>
      <div className="grid grid-cols-2 gap-4">
        <YearField name="startYear" label="Start year" />
        <YearField name="endYear" label="End year" disabled={isCurrent === true} />
      </div>
      <TextField name="description" label="Description (optional)" maxLength={600} multiline />
    </>
  );
}
