import { useState } from 'react';

import { MediaDetails } from '../components/media/media-details';
import { MediaLibraryGrid } from '../components/media/media-grid';
import { UploadDropzone } from '../components/media/upload-dropzone';
import { useMediaLibrary } from '../hooks/use-media';

/** <admin>/media: upload, browse, describe and delete images (docs/admin.md#media-library). */
export function MediaPage() {
  const { items } = useMediaLibrary();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = items.find((item) => item.id === selectedId) ?? null;

  return (
    <div className="flex flex-col gap-6">
      <title>Media · Admin</title>
      <div className="flex flex-col gap-1">
        <h1 className="text-h3 font-bold tracking-snug text-ink-900">Media</h1>
        <p className="text-sm text-ink-500">
          Images for your profile, projects and posts. Select one to edit its alt text or delete it.
        </p>
      </div>

      <UploadDropzone onUploaded={(item) => setSelectedId(item.id)} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <MediaLibraryGrid
          selectedId={selectedId}
          onSelect={(item) => setSelectedId(item.id === selectedId ? null : item.id)}
        />
        {selected ? (
          // Above the grid on small screens, a sticky side panel on large ones.
          <div className="order-first lg:sticky lg:top-6 lg:order-none">
            <MediaDetails key={selected.id} item={selected} onDeleted={() => setSelectedId(null)} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
