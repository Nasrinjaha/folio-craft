import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  ArrowUp,
  Code,
  FileUp,
  GripVertical,
  Hash,
  Heading2,
  ImageIcon,
  Pilcrow,
  Quote,
  Trash2,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { lazy, Suspense, useRef, useState } from 'react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import {
  BLOCK_CAPTION_MAX,
  BLOCK_CONTENT_MAX,
  BLOCKS_MAX,
  plainToRich,
} from '@my-portfolio/shared';
import type {
  AdminMediaRef,
  BlockType,
  CreatePostInput,
  PostFormValues,
  RichParagraph,
} from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import { Icon } from '@/components/core/icon';
import { IconButton } from '@/components/core/icon-button';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { focusRing } from '@/lib/focus';
import { cn } from '@/lib/utils';

import type { FormBlock, SkippedImage } from '../../lib/markdown-import';
import type { MediaLookup } from '../../lib/post-form';
import { firstErrorMessage, toMediaRef } from '../../lib/post-form';
import { MediaPicker } from '../media/media-picker';
import { borderFor, controlClass, errorClass } from './field-styles';

const BLOCK_META: Record<BlockType, { label: string; icon: LucideIcon; placeholder: string }> = {
  P: { label: 'Paragraph', icon: Pilcrow, placeholder: 'Write a paragraph…' },
  H2: { label: 'Heading', icon: Heading2, placeholder: 'A section heading' },
  PRE: { label: 'Code', icon: Code, placeholder: 'Paste code or preformatted text' },
  QUOTE: { label: 'Quote', icon: Quote, placeholder: 'A quotation' },
  MD: {
    label: 'Markdown',
    icon: Hash,
    placeholder: 'Write Markdown: lists, tables, **bold**, [links](https://…)',
  },
  IMAGE: { label: 'Image', icon: ImageIcon, placeholder: 'Caption (optional)' },
};

const TEXT_TYPES = ['P', 'H2', 'PRE', 'QUOTE', 'MD'] as const;

const IMPORT_MAX_BYTES = 1024 * 1024;
const IMPORT_EXTENSION = /\.(md|markdown)$/i;

/** The single empty paragraph a new post starts with: an import replaces it instead of following it. */
function isStarterParagraph(blocks: FormBlock[]): boolean {
  if (blocks.length !== 1 || blocks[0]?.blockType !== 'P') return false;
  const rich = blocks[0].rich as RichParagraph | undefined;
  const text = rich?.content[0]?.content?.map((node) => node.text).join('') ?? blocks[0].content;
  return !text?.trim();
}

// Tiptap loads only when a post is opened, not with the posts list.
const RichParagraphEditor = lazy(() =>
  import('./rich-paragraph-editor').then((module) => ({ default: module.RichParagraphEditor })),
);

type Form = ReturnType<typeof useFormContext<PostFormValues, unknown, CreatePostInput>>;

// Which block an image pick is for: a new one at the end, or replacing one's image.
type Picking = { mode: 'add' } | { mode: 'replace'; index: number } | null;

export interface BlockEditorProps {
  media: MediaLookup;
  onMediaSeen: (media: AdminMediaRef) => void;
}

/**
 * The post body: add, edit, reorder (drag the handle, use the keyboard, or the arrow buttons) and
 * remove blocks, or import a .md file as blocks. A post always keeps at least one block.
 */
export function BlockEditor({ media, onMediaSeen }: BlockEditorProps) {
  const form = useFormContext<PostFormValues, unknown, CreatePostInput>();
  const { fields, append, remove, move, replace } = useFieldArray({
    control: form.control,
    name: 'blocks',
  });
  const [picking, setPicking] = useState<Picking>(null);
  const [importing, setImporting] = useState(false);
  const [skippedImages, setSkippedImages] = useState<SkippedImage[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const listError = form.getFieldState('blocks', form.formState).error;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = fields.findIndex((field) => field.id === active.id);
    const to = fields.findIndex((field) => field.id === over.id);
    if (from >= 0 && to >= 0) move(from, to);
  }

  async function handleImport(file: File) {
    if (!IMPORT_EXTENSION.test(file.name)) {
      toast.error('Choose a .md or .markdown file');
      return;
    }
    if (file.size > IMPORT_MAX_BYTES) {
      toast.error('That file is over 1 MB');
      return;
    }
    setImporting(true);
    try {
      // The parser loads only now, alongside reading the file.
      const [{ markdownToBlocks }, text] = await Promise.all([
        import('../../lib/markdown-import'),
        file.text(),
      ]);
      const result = markdownToBlocks(text);
      setSkippedImages(result.images);
      if (result.blocks.length === 0) {
        toast.error('Nothing to import: the file has no text');
        return;
      }
      const current = form.getValues('blocks');
      const replaceStarter = isStarterParagraph(current);
      if ((replaceStarter ? 0 : current.length) + result.blocks.length > BLOCKS_MAX) {
        toast.error(
          `A post can have at most ${BLOCKS_MAX} blocks: this file adds ${result.blocks.length}`,
        );
        return;
      }
      if (replaceStarter) replace(result.blocks);
      else append(result.blocks);
      const count = result.blocks.length;
      toast.success(`Imported ${count} ${count === 1 ? 'block' : 'blocks'}`, {
        description: result.skippedHtml
          ? `${result.skippedHtml} piece${result.skippedHtml === 1 ? '' : 's'} of raw HTML left out.`
          : undefined,
      });
    } catch {
      toast.error('Could not read that file');
    } finally {
      setImporting(false);
    }
  }

  return (
    <section aria-labelledby="blocks-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="blocks-heading" className="text-[17px] font-bold text-ink-900">
          Body
        </h2>
        <p className="text-[13px] text-ink-500">
          Drag a block by its handle, or focus the handle and press Space, then the arrow keys.
        </p>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext
          items={fields.map((field) => field.id)}
          strategy={verticalListSortingStrategy}
        >
          <ol className="flex flex-col gap-3">
            {fields.map((field, index) => (
              <SortableBlock
                key={field.id}
                id={field.id}
                index={index}
                count={fields.length}
                form={form}
                media={media}
                onMove={move}
                onRemove={remove}
                onPickImage={() => setPicking({ mode: 'replace', index })}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>

      {listError?.message ? <p className={errorClass}>{listError.message}</p> : null}

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-default bg-white p-3">
        <span className="px-1 text-[13px] font-semibold text-ink-500">Add</span>
        {TEXT_TYPES.map((type) => (
          <Button
            key={type}
            variant="ghost"
            size="sm"
            iconLeft={BLOCK_META[type].icon}
            onClick={() =>
              append(
                type === 'P'
                  ? { blockType: 'P', rich: plainToRich('') }
                  : { blockType: type, content: '' },
              )
            }
          >
            {BLOCK_META[type].label}
          </Button>
        ))}
        <Button
          variant="ghost"
          size="sm"
          iconLeft={ImageIcon}
          onClick={() => setPicking({ mode: 'add' })}
        >
          Image
        </Button>
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-ink-100" />
        <Button
          variant="ghost"
          size="sm"
          iconLeft={FileUp}
          disabled={importing}
          onClick={() => fileInput.current?.click()}
        >
          {importing ? 'Importing…' : 'Import .md'}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept=".md,.markdown,text/markdown"
          className="hidden"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Reset so choosing the same file again still fires a change.
            event.target.value = '';
            if (file) void handleImport(file);
          }}
        />
      </div>

      {skippedImages.length > 0 ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-default bg-lavender-50 p-3 text-[13px] text-ink-700"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p className="font-semibold text-ink-900">
              {skippedImages.length === 1 ? '1 image was' : `${skippedImages.length} images were`}{' '}
              not imported. Add them as Image blocks from the media library:
            </p>
            <ul className="flex flex-col gap-1">
              {skippedImages.map((image, index) => (
                <li key={`${index}-${image.url}`} className="break-all">
                  <span className="font-medium">{image.alt || 'No alt text'}</span>
                  {image.url ? <span className="text-ink-500"> — {image.url}</span> : null}
                </li>
              ))}
            </ul>
          </div>
          <IconButton
            icon={X}
            label="Dismiss the skipped images list"
            size={32}
            onClick={() => setSkippedImages([])}
          />
        </div>
      ) : null}

      <MediaPicker
        open={picking !== null}
        onOpenChange={(open) => {
          if (!open) setPicking(null);
        }}
        title={picking?.mode === 'replace' ? 'Change the image' : 'Add an image'}
        onSelect={(item) => {
          onMediaSeen(toMediaRef(item));
          if (picking?.mode === 'replace') {
            form.setValue(`blocks.${picking.index}.mediaId`, item.id, {
              shouldDirty: true,
              shouldValidate: form.formState.isSubmitted,
            });
          } else {
            append({ blockType: 'IMAGE', mediaId: item.id, content: '' });
          }
        }}
      />
    </section>
  );
}

interface SortableBlockProps {
  id: string;
  index: number;
  count: number;
  form: Form;
  media: MediaLookup;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  onPickImage: () => void;
}

function SortableBlock({
  id,
  index,
  count,
  form,
  media,
  onMove,
  onRemove,
  onPickImage,
}: SortableBlockProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  const blockType = useWatch({ control: form.control, name: `blocks.${index}.blockType` });
  const mediaId = useWatch({ control: form.control, name: `blocks.${index}.mediaId` });
  const meta = BLOCK_META[blockType];
  const contentError = form.getFieldState(`blocks.${index}.content`, form.formState).error?.message;
  const mediaError = form.getFieldState(`blocks.${index}.mediaId`, form.formState).error?.message;
  // Nested for rich text, e.g. blocks.0.rich.content.0.content.2.marks.0.attrs.href.
  const richError = firstErrorMessage(
    form.getFieldState(`blocks.${index}.rich`, form.formState).error,
  );
  const image = mediaId ? media.get(mediaId) : undefined;
  const label = `${meta.label} block ${index + 1} of ${count}`;
  const onlyBlock = count === 1;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex gap-3 rounded-xl border border-subtle bg-white p-3 shadow-sm',
        isDragging && 'ring-primary-300 relative z-10 shadow-lg ring-2',
      )}
      aria-label={label}
    >
      <div className="flex flex-col items-center gap-1">
        <button
          type="button"
          ref={setActivatorNodeRef}
          className={cn(
            'grid size-8 cursor-grab touch-none place-items-center rounded-md text-ink-400 hover:bg-ink-50 hover:text-ink-700 active:cursor-grabbing',
            focusRing,
          )}
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${label}`}
        >
          <Icon icon={GripVertical} size={18} />
        </button>
        <IconButton
          icon={ArrowUp}
          label={`Move ${label} up`}
          size={32}
          disabled={index === 0}
          onClick={() => onMove(index, index - 1)}
        />
        <IconButton
          icon={ArrowDown}
          label={`Move ${label} down`}
          size={32}
          disabled={index === count - 1}
          onClick={() => onMove(index, index + 1)}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-500">
            <Icon icon={meta.icon} size={15} />
            {meta.label}
          </span>
          <IconButton
            icon={Trash2}
            label={onlyBlock ? 'A post needs at least one block' : `Remove ${label}`}
            size={32}
            disabled={onlyBlock}
            onClick={() => onRemove(index)}
          />
        </div>

        {blockType === 'P' ? (
          <Suspense fallback={<Skeleton className="h-[104px] rounded-md bg-ink-100" />}>
            <RichParagraphEditor
              initial={form.getValues(`blocks.${index}.rich`) as RichParagraph}
              label={label}
              error={richError}
              onChange={(doc) =>
                form.setValue(`blocks.${index}.rich`, doc, {
                  shouldDirty: true,
                  shouldValidate: form.formState.isSubmitted,
                })
              }
            />
          </Suspense>
        ) : blockType === 'IMAGE' ? (
          <div className="flex flex-col gap-2">
            {image ? (
              <img
                src={image.secureUrl}
                alt={image.altText}
                className="max-h-72 w-full rounded-lg border border-subtle object-contain"
              />
            ) : (
              <div className="grid h-32 place-items-center rounded-lg border border-dashed border-default text-sm text-ink-500">
                {mediaId ? 'Image preview unavailable' : 'No image chosen'}
              </div>
            )}
            <Button variant="secondary" size="sm" onClick={onPickImage}>
              {mediaId ? 'Change image' : 'Choose image'}
            </Button>
            {mediaError ? <p className={errorClass}>{mediaError}</p> : null}
            <input
              type="text"
              aria-label={`Caption for ${label}`}
              placeholder={meta.placeholder}
              maxLength={BLOCK_CAPTION_MAX}
              className={cn(controlClass, borderFor(contentError))}
              {...form.register(`blocks.${index}.content`)}
            />
          </div>
        ) : (
          <Textarea
            aria-label={label}
            placeholder={meta.placeholder}
            maxLength={BLOCK_CONTENT_MAX}
            aria-invalid={contentError ? true : undefined}
            className={cn(
              'min-h-12 rounded-md border bg-white px-4 py-3 text-[15px] text-ink-900 md:text-[15px]',
              borderFor(contentError),
              blockType === 'H2' && 'text-[19px] font-bold md:text-[19px]',
              (blockType === 'PRE' || blockType === 'MD') && 'font-mono text-[14px] md:text-[14px]',
              blockType === 'QUOTE' && 'border-l-primary-300 border-l-4 italic',
            )}
            spellCheck={blockType !== 'PRE' && blockType !== 'MD'}
            {...form.register(`blocks.${index}.content`)}
          />
        )}
        {contentError && blockType !== 'P' ? <p className={errorClass}>{contentError}</p> : null}
      </div>
    </li>
  );
}
