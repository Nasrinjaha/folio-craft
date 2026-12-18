import { ImageUp, RotateCw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { toast } from 'sonner';

import type { MediaItem } from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import { Icon } from '@/components/core/icon';
import { focusRing } from '@/lib/focus';
import { cn } from '@/lib/utils';

import { mediaErrorMessage, useUploadMedia } from '../../hooks/use-media';
import { ACCEPTED_IMAGE_TYPES, checkFile, FILE_RULES } from '../../lib/cloudinary-upload';

interface UploadEntry {
  key: number;
  file: File;
  progress: number;
  status: 'uploading' | 'error' | 'rejected';
  error?: string;
}

export interface UploadDropzoneProps {
  /** Called once per image saved to the library. */
  onUploaded?: (item: MediaItem) => void;
  /** Shorter version for the MediaPicker dialog. */
  compact?: boolean;
}

let nextKey = 0;

/**
 * Drag and drop (or choose) images: each file is checked, uploaded straight to Cloudinary with a
 * signature and saved. Finished files leave the list; the library shows them.
 */
export function UploadDropzone({ onUploaded, compact = false }: UploadDropzoneProps) {
  const upload = useUploadMedia();
  const inputRef = useRef<HTMLInputElement>(null);
  const controllers = useRef(new Map<number, AbortController>());
  const [entries, setEntries] = useState<UploadEntry[]>([]);
  const [dragging, setDragging] = useState(false);

  // Cancel uploads still running when the page or dialog closes.
  useEffect(() => {
    const running = controllers.current;
    return () => {
      for (const controller of running.values()) controller.abort();
    };
  }, []);

  function patch(key: number, change: Partial<UploadEntry>) {
    setEntries((current) =>
      current.map((entry) => (entry.key === key ? { ...entry, ...change } : entry)),
    );
  }

  function remove(key: number) {
    controllers.current.get(key)?.abort();
    controllers.current.delete(key);
    setEntries((current) => current.filter((entry) => entry.key !== key));
  }

  function start(key: number, file: File) {
    const controller = new AbortController();
    controllers.current.set(key, controller);
    patch(key, { status: 'uploading', progress: 0, error: undefined });
    upload(file, (fraction) => patch(key, { progress: fraction }), controller.signal)
      .then((item) => {
        controllers.current.delete(key);
        setEntries((current) => current.filter((entry) => entry.key !== key));
        toast.success('Image uploaded', { description: file.name });
        onUploaded?.(item);
      })
      .catch((error: unknown) => {
        controllers.current.delete(key);
        if (error instanceof DOMException && error.name === 'AbortError') return;
        patch(key, { status: 'error', error: mediaErrorMessage(error) });
      });
  }

  function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const added: UploadEntry[] = [];
    for (const file of Array.from(files)) {
      const key = nextKey++;
      const problem = checkFile(file);
      added.push(
        problem
          ? { key, file, progress: 0, status: 'rejected', error: problem }
          : { key, file, progress: 0, status: 'uploading' },
      );
    }
    setEntries((current) => [...current, ...added]);
    for (const entry of added) if (entry.status === 'uploading') start(entry.key, entry.file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed text-center transition duration-fast ease-out-soft',
          compact ? 'px-4 py-5' : 'px-6 py-10',
          dragging ? 'border-primary-400 bg-lavender-50' : 'border-default bg-white',
        )}
      >
        <Icon icon={ImageUp} size={compact ? 22 : 28} className="text-accent-600" />
        <p className="text-sm text-ink-700">
          Drag images here, or{' '}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className={cn(
              'rounded-sm font-semibold text-accent-600 underline underline-offset-2',
              focusRing,
            )}
          >
            choose files
          </button>
        </p>
        <p className="text-[13px] text-ink-500">{FILE_RULES}</p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = '';
          }}
        />
      </div>

      {entries.length > 0 ? (
        <ul className="flex flex-col gap-2" aria-label="Uploads">
          {entries.map((entry) => (
            <li
              key={entry.key}
              className="flex flex-col gap-2 rounded-lg border border-subtle bg-white px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink-900">
                  {entry.file.name}
                </span>
                {entry.status === 'error' ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    iconLeft={RotateCw}
                    onClick={() => start(entry.key, entry.file)}
                  >
                    Retry
                  </Button>
                ) : null}
                <button
                  type="button"
                  onClick={() => remove(entry.key)}
                  aria-label={
                    entry.status === 'uploading'
                      ? `Cancel uploading ${entry.file.name}`
                      : `Dismiss ${entry.file.name}`
                  }
                  className={cn('rounded-sm p-1 text-ink-500 hover:text-ink-900', focusRing)}
                >
                  <Icon icon={X} size={16} />
                </button>
              </div>
              {entry.status === 'uploading' ? (
                <div
                  role="progressbar"
                  aria-label={`Uploading ${entry.file.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(entry.progress * 100)}
                  className="h-1.5 overflow-hidden rounded-full bg-ink-100"
                >
                  <div
                    className="h-full rounded-full bg-primary-400 transition-[width] duration-fast"
                    style={{ width: `${Math.round(entry.progress * 100)}%` }}
                  />
                </div>
              ) : (
                <p role="alert" className="text-[13px] text-error">
                  {entry.error}
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
