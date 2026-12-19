import { ImagePlus, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { slugify } from '@my-portfolio/shared';
import type {
  AdminMediaRef,
  CreatePostInput,
  PostFormValues,
  PostType,
} from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import { Icon } from '@/components/core/icon';
import { Input } from '@/components/forms/input';
import { focusRing } from '@/lib/focus';
import { cn } from '@/lib/utils';

import { SECTION_LABEL, useAdminCategories } from '../../hooks/use-categories';
import type { MediaLookup } from '../../lib/post-form';
import { toMediaRef } from '../../lib/post-form';
import { MediaPicker } from '../media/media-picker';
import { borderFor, controlClass, errorClass, hintClass, labelClass } from './field-styles';

const TYPES: PostType[] = ['BLOG', 'JOURNAL'];

type Form = ReturnType<typeof useFormContext<PostFormValues, unknown, CreatePostInput>>;

function errorOf(form: Form, name: Parameters<Form['getFieldState']>[0]): string | undefined {
  return form.getFieldState(name, form.formState).error?.message;
}

export interface PostMainFieldsProps {
  /** The slug follows the title until the owner edits it (always off for saved posts). */
  slugFollowsTitle: boolean;
  onSlugFollowsTitleChange: (follows: boolean) => void;
}

/** Title, slug and excerpt: the main column above the blocks. */
export function PostMainFields({
  slugFollowsTitle,
  onSlugFollowsTitleChange,
}: PostMainFieldsProps) {
  const form = useFormContext<PostFormValues, unknown, CreatePostInput>();
  const excerpt = useWatch({ control: form.control, name: 'excerpt' }) ?? '';

  return (
    <div className="flex flex-col gap-5">
      <Input
        label="Title"
        maxLength={160}
        autoComplete="off"
        error={errorOf(form, 'title')}
        {...form.register('title', {
          onChange: (event: { target: { value: string } }) => {
            if (slugFollowsTitle) {
              form.setValue('slug', slugify(event.target.value), { shouldDirty: true });
            }
          },
        })}
      />
      <div className="flex flex-col gap-2">
        <Input
          label="Slug"
          maxLength={120}
          autoComplete="off"
          spellCheck={false}
          error={errorOf(form, 'slug')}
          hint="The post's address: /posts/your-slug. Lowercase letters, numbers and dashes."
          {...form.register('slug', { onChange: () => onSlugFollowsTitleChange(false) })}
        />
        {slugFollowsTitle ? null : (
          <button
            type="button"
            className={cn(
              'text-primary-600 inline-flex w-fit items-center gap-1.5 rounded text-[13px] font-semibold hover:underline',
              focusRing,
            )}
            onClick={() => {
              form.setValue('slug', slugify(form.getValues('title')), {
                shouldDirty: true,
                shouldValidate: form.formState.isSubmitted,
              });
              onSlugFollowsTitleChange(true);
            }}
          >
            <Icon icon={RotateCcw} size={14} />
            Make it from the title
          </button>
        )}
      </div>
      <Input
        label="Excerpt"
        multiline
        rows={3}
        maxLength={300}
        error={errorOf(form, 'excerpt')}
        hint={`${excerpt.length}/300 · Shown on post cards and under the title.`}
        {...form.register('excerpt')}
      />
    </div>
  );
}

export interface PostSideFieldsProps {
  media: MediaLookup;
  onMediaSeen: (media: AdminMediaRef) => void;
}

/** Type, category, read time, location or featured, and the cover: the side panel. */
export function PostSideFields({ media, onMediaSeen }: PostSideFieldsProps) {
  const form = useFormContext<PostFormValues, unknown, CreatePostInput>();
  const postType = useWatch({ control: form.control, name: 'postType' });
  const categoryId = useWatch({ control: form.control, name: 'categoryId' });
  const coverMediaId = useWatch({ control: form.control, name: 'coverMediaId' });
  const categories = useAdminCategories(postType);
  const [picking, setPicking] = useState(false);

  const cover = coverMediaId ? media.get(coverMediaId) : undefined;
  const categoryError = errorOf(form, 'categoryId');
  const readTimeError = errorOf(form, 'readTimeMin');
  const featuredError = errorOf(form, 'isFeatured');

  function changeType(next: PostType) {
    if (next === postType) return;
    const options = { shouldDirty: true } as const;
    form.setValue('postType', next, options);
    // Categories belong to one section, and each type has its own fields.
    form.setValue('categoryId', undefined as unknown as number, options);
    if (next === 'BLOG') form.setValue('location', '', options);
    if (next === 'JOURNAL') form.setValue('isFeatured', false, options);
    if (form.formState.isSubmitted) void form.trigger(['categoryId', 'location', 'isFeatured']);
  }

  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className={cn(labelClass, 'mb-2')}>Type</legend>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-lavender-100 p-1">
          {TYPES.map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={postType === type}
              onClick={() => changeType(type)}
              className={cn(
                'h-9 rounded-md text-[14px] font-semibold text-ink-700',
                postType === type && 'bg-white text-ink-900 shadow-sm',
                focusRing,
              )}
            >
              {SECTION_LABEL[type]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor="post-category" className={labelClass}>
          Category
        </label>
        <select
          id="post-category"
          className={cn(controlClass, borderFor(categoryError))}
          value={categoryId ? String(categoryId) : ''}
          disabled={categories.isPending}
          aria-invalid={categoryError ? true : undefined}
          aria-describedby={categoryError ? 'post-category-error' : undefined}
          onChange={(event) =>
            form.setValue('categoryId', Number(event.target.value), {
              shouldDirty: true,
              shouldValidate: form.formState.isSubmitted,
            })
          }
        >
          <option value="" disabled>
            {categories.isPending ? 'Loading…' : `Choose a ${SECTION_LABEL[postType]} category`}
          </option>
          {categories.data?.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        {categoryError ? (
          <p id="post-category-error" className={errorClass}>
            {categoryError}
          </p>
        ) : categories.isError ? (
          <p className={errorClass}>Couldn&apos;t load the categories.</p>
        ) : categories.data?.length === 0 ? (
          <p className={hintClass}>
            No {SECTION_LABEL[postType]} categories yet. Add one on the Categories page.
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="post-read-time" className={labelClass}>
          Read time (minutes)
        </label>
        <input
          id="post-read-time"
          type="number"
          min={1}
          max={120}
          inputMode="numeric"
          className={cn(controlClass, borderFor(readTimeError))}
          aria-invalid={readTimeError ? true : undefined}
          {...form.register('readTimeMin', { valueAsNumber: true })}
        />
        {readTimeError ? <p className={errorClass}>{readTimeError}</p> : null}
      </div>

      {postType === 'JOURNAL' ? (
        <Input
          label="Location"
          maxLength={120}
          autoComplete="off"
          hint="Optional, e.g. Kyoto, Japan."
          error={errorOf(form, 'location')}
          {...form.register('location')}
        />
      ) : (
        <div className="flex flex-col gap-2">
          <label className="flex items-start gap-3 rounded-md border border-default bg-white px-4 py-3">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-primary-500"
              {...form.register('isFeatured')}
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-[15px] font-semibold text-ink-900">Featured</span>
              <span className="text-[13px] text-ink-500">Shown first on the Blog page.</span>
            </span>
          </label>
          {featuredError ? <p className={errorClass}>{featuredError}</p> : null}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <span className={labelClass}>Cover image</span>
        {cover ? (
          <div className="flex flex-col gap-2">
            <img
              src={cover.secureUrl}
              alt={cover.altText}
              className="aspect-[21/9] w-full rounded-lg border border-subtle object-cover"
            />
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setPicking(true)}>
                Change
              </Button>
              <Button
                variant="ghost"
                size="sm"
                iconLeft={X}
                onClick={() => form.setValue('coverMediaId', null, { shouldDirty: true })}
              >
                Remove
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            iconLeft={ImagePlus}
            onClick={() => setPicking(true)}
          >
            Choose a cover
          </Button>
        )}
        {errorOf(form, 'coverMediaId') ? (
          <p className={errorClass}>{errorOf(form, 'coverMediaId')}</p>
        ) : (
          <p className={hintClass}>Optional. Without one, a soft gradient is shown.</p>
        )}
      </div>

      <MediaPicker
        open={picking}
        onOpenChange={setPicking}
        title="Choose a cover image"
        onSelect={(item) => {
          onMediaSeen(toMediaRef(item));
          form.setValue('coverMediaId', item.id, { shouldDirty: true });
        }}
      />
    </div>
  );
}
