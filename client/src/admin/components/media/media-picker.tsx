import { useState } from 'react';

import type { MediaItem } from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '@/components/ui/dialog';

import { useMediaLibrary } from '../../hooks/use-media';
import { MediaLibraryGrid } from './media-grid';
import { UploadDropzone } from './upload-dropzone';

export interface MediaPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the chosen image; the dialog then closes. */
  onSelect: (item: MediaItem) => void;
  title?: string;
}

/**
 * Choose an image from the library, or upload a new one (it is selected automatically).
 * For the post editor, profile photo and project images (docs/admin.md).
 */
export function MediaPicker({
  open,
  onOpenChange,
  onSelect,
  title = 'Choose an image',
}: MediaPickerProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-4xl">
        <DialogTitle className="text-[19px] font-bold tracking-snug text-ink-900">
          {title}
        </DialogTitle>
        {/* Mounted only while open, so the library loads when the picker is used. */}
        {open ? (
          <PickerBody
            onCancel={() => onOpenChange(false)}
            onChoose={(item) => {
              onSelect(item);
              onOpenChange(false);
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function PickerBody({
  onCancel,
  onChoose,
}: {
  onCancel: () => void;
  onChoose: (item: MediaItem) => void;
}) {
  const { items } = useMediaLibrary();
  const [selected, setSelected] = useState<MediaItem | null>(null);
  // Prefer the library's copy (fresh alt text), else the just-uploaded item.
  const chosen = items.find((item) => item.id === selected?.id) ?? selected;

  return (
    <div className="flex flex-col gap-5">
      <UploadDropzone compact onUploaded={setSelected} />
      <MediaLibraryGrid
        selectedId={chosen?.id ?? null}
        onSelect={setSelected}
        emptyMessage="Upload an image above to use it."
      />
      <DialogFooter className="sticky bottom-0 mx-0 mb-0 rounded-none border-t border-subtle bg-white px-0 pt-4 pb-0">
        <Button variant="secondary" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="sm" disabled={!chosen} onClick={() => chosen && onChoose(chosen)}>
          Use image
        </Button>
      </DialogFooter>
    </div>
  );
}
