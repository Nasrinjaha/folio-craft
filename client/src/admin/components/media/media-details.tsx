import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';

import { MEDIA_ALT_TEXT_MAX, updateMediaBodySchema } from '@my-portfolio/shared';
import type { MediaLibraryItem, MediaUsage } from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import { Input } from '@/components/forms/input';
import { cloudinaryUrl } from '@/lib/images';

import { mediaErrorMessage, useDeleteMedia, useUpdateAltText } from '../../hooks/use-media';
import { ConfirmDialog } from '../confirm-dialog';

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** One line per place the image is used. */
function usageLines(usage: MediaUsage): string[] {
  return [
    ...(usage.ownerPhoto ? ['Profile photo'] : []),
    ...usage.postCovers.map((post) => `Cover of "${post.title}"`),
    ...usage.projects.map((project) => `Image of project "${project.name}"`),
    ...usage.postBlocks.map((post) => `Image in the body of "${post.title}"`),
  ];
}

/** References a delete would clear (ON DELETE SET NULL); post-body images block it instead. */
function clearedOnDelete(usage: MediaUsage): string[] {
  return [
    ...(usage.ownerPhoto ? ['your profile photo'] : []),
    ...usage.postCovers.map((post) => `the cover of "${post.title}"`),
    ...usage.projects.map((project) => `the project "${project.name}"`),
  ];
}

export interface MediaDetailsProps {
  item: MediaLibraryItem;
  onDeleted: () => void;
}

/**
 * The selected image: preview, facts, alt text, where it is used, and delete.
 * Render with `key={item.id}` so the form resets when the selection changes.
 */
export function MediaDetails({ item, onDeleted }: MediaDetailsProps) {
  const updateAlt = useUpdateAltText();
  const remove = useDeleteMedia();
  const [altText, setAltText] = useState(item.altText);
  const [altError, setAltError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const usage = usageLines(item.usedIn);
  const cleared = clearedOnDelete(item.usedIn);
  const blocked = item.usedIn.postBlocks.length > 0;

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = updateMediaBodySchema.safeParse({ altText });
    if (!parsed.success) {
      setAltError(parsed.error.issues[0]?.message);
      return;
    }
    setAltError(undefined);
    setSaved(false);
    updateAlt.mutate(
      { id: item.id, altText: parsed.data.altText },
      {
        onSuccess: (updated) => {
          setAltText(updated.altText);
          setSaved(true);
        },
        onError: (error) => setAltError(mediaErrorMessage(error)),
      },
    );
  }

  function handleDelete() {
    remove.mutate(item.id, {
      onSuccess: () => {
        setConfirming(false);
        toast.success('Image deleted', { description: 'Removed from the library and Cloudinary.' });
        onDeleted();
      },
    });
  }

  return (
    <section
      aria-label="Selected image"
      className="flex flex-col gap-5 rounded-xl border border-subtle bg-white p-5 shadow-sm"
    >
      <img
        src={cloudinaryUrl(item.secureUrl, 680)}
        alt={item.altText}
        width={item.width}
        height={item.height}
        className="max-h-[320px] w-full rounded-lg bg-ink-50 object-contain"
      />

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
        <dt className="text-ink-500">File</dt>
        <dd className="truncate text-ink-900">{item.cloudinaryPublicId}</dd>
        <dt className="text-ink-500">Size</dt>
        <dd className="text-ink-900">
          {item.width} × {item.height} · {item.format.toUpperCase()} · {formatBytes(item.bytes)}
        </dd>
      </dl>

      <form noValidate onSubmit={handleSave} className="flex flex-col gap-3">
        <Input
          label="Alt text"
          multiline
          rows={2}
          value={altText}
          maxLength={MEDIA_ALT_TEXT_MAX}
          onChange={(event) => {
            setAltText(event.target.value);
            setSaved(false);
          }}
          error={altError}
          hint="Describe the image for people who can't see it. Leave empty if it's decorative."
        />
        <div className="flex items-center gap-3">
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            disabled={updateAlt.isPending || altText.trim() === item.altText}
          >
            {updateAlt.isPending ? 'Saving…' : 'Save alt text'}
          </Button>
          {saved ? (
            <span role="status" className="text-[13px] text-ink-500">
              Saved
            </span>
          ) : null}
        </div>
      </form>

      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-ink-700">Used in</h2>
        {usage.length > 0 ? (
          <ul className="flex list-disc flex-col gap-1 pl-5 text-[13px] text-ink-900">
            {usage.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-ink-500">Not used anywhere yet.</p>
        )}
      </div>

      <div>
        <Button
          variant="ghost"
          size="sm"
          iconLeft={Trash2}
          onClick={() => {
            remove.reset();
            setConfirming(true);
          }}
        >
          Delete image
        </Button>
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this image?"
        confirmLabel="Delete"
        pending={remove.isPending}
        error={remove.isError ? mediaErrorMessage(remove.error) : undefined}
        onConfirm={handleDelete}
        description={
          <>
            <p>It will be removed from the library and from Cloudinary. This can't be undone.</p>
            {blocked ? (
              <p>
                It is used in the body of{' '}
                {item.usedIn.postBlocks.map((post) => `"${post.title}"`).join(', ')}, so it can't be
                deleted until it's removed from{' '}
                {item.usedIn.postBlocks.length === 1 ? 'that post' : 'those posts'}.
              </p>
            ) : null}
            {cleared.length > 0 ? <p>It will also be removed from {cleared.join(', ')}.</p> : null}
          </>
        }
      />
    </section>
  );
}
