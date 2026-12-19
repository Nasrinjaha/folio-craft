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
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import type { ProfileListItems, ProfileListName } from '@my-portfolio/shared';

import { ErrorState } from '@/components/content/error-state';
import { Button } from '@/components/core/button';
import { Icon } from '@/components/core/icon';
import { IconButton } from '@/components/core/icon-button';
import { Skeleton } from '@/components/ui/skeleton';
import { focusRing } from '@/lib/focus';
import { iconFor } from '@/lib/icon-registry';
import { cn } from '@/lib/utils';

import { useDeleteListItem, useProfileList, useReorderList } from '../../hooks/use-admin-profile';
import { TONE_SWATCH } from '../../lib/profile-display';
import type { ListUiConfig, RowSummary } from '../../lib/profile-lists';
import { ConfirmDialog } from '../confirm-dialog';
import { ItemDialog } from './item-dialog';

export interface ListSectionProps<N extends ProfileListName> {
  config: ListUiConfig<N>;
}

type Editing<N extends ProfileListName> = { item: ProfileListItems[N] | null } | null;

/**
 * One profile list: add, edit, delete (after a confirm) and, unless the list sorts itself, reorder
 * by dragging the handle or with the keyboard (focus the handle, Space, arrow keys, Space).
 */
export function ListSection<N extends ProfileListName>({ config }: ListSectionProps<N>) {
  const list = useProfileList(config.name);
  const remove = useDeleteListItem(config.name, config.itemLabel);
  const reorder = useReorderList(config.name);
  const [editing, setEditing] = useState<Editing<N>>(null);
  const [deleting, setDeleting] = useState<ProfileListItems[N] | null>(null);
  const items = list.data ?? [];
  const headingId = `${config.name}-heading`;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((item) => item.id === active.id);
    const to = items.findIndex((item) => item.id === over.id);
    if (from < 0 || to < 0) return;
    reorder.mutate(arrayMove(items, from, to).map((item) => item.id));
  }

  const addButton = (
    <Button
      size="sm"
      variant="secondary"
      iconLeft={Plus}
      onClick={() => setEditing({ item: null })}
    >
      Add {config.itemLabel}
    </Button>
  );

  return (
    <section
      id={config.name}
      aria-labelledby={headingId}
      className="flex scroll-mt-6 flex-col gap-4 rounded-2xl border border-subtle bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id={headingId} className="text-[17px] font-bold text-ink-900">
            {config.title}
          </h2>
          <p className="text-[13px] text-ink-500">{config.description}</p>
        </div>
        {items.length > 0 ? addButton : null}
      </div>

      {list.isPending ? (
        <div
          className="flex flex-col gap-2"
          aria-busy="true"
          aria-label={`Loading ${config.title}`}
        >
          <Skeleton className="h-14 rounded-lg bg-ink-100" />
          <Skeleton className="h-14 rounded-lg bg-ink-100" />
        </div>
      ) : list.isError ? (
        <ErrorState
          title={`Couldn't load ${config.title.toLowerCase()}`}
          onRetry={() => void list.refetch()}
        />
      ) : items.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-default p-5">
          <p className="text-sm text-ink-500">{config.emptyText}</p>
          {addButton}
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext
            items={items.map((item) => item.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul className="flex flex-col gap-2">
              {items.map((item, index) => (
                <ListRow
                  key={item.id}
                  id={item.id}
                  summary={config.summary(item)}
                  label={`${config.itemLabel} ${index + 1} of ${items.length}`}
                  sortable={config.sortable && items.length > 1}
                  onEdit={() => setEditing({ item })}
                  onDelete={() => setDeleting(item)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      <ItemDialog
        config={config}
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        item={editing?.item}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={`Delete this ${config.itemLabel}?`}
        description={
          <p>
            {deleting ? <strong>{config.summary(deleting).title}</strong> : null} will be removed
            from your site. This can&apos;t be undone.
          </p>
        }
        confirmLabel="Delete"
        pending={remove.isPending}
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, { onSettled: () => setDeleting(null) });
        }}
      />
    </section>
  );
}

interface ListRowProps {
  id: number;
  summary: RowSummary;
  label: string;
  sortable: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

function ListRow({ id, summary, label, sortable, onEdit, onDelete }: ListRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled: !sortable });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      aria-label={label}
      className={cn(
        'flex items-center gap-3 rounded-lg border border-subtle bg-white p-2 pr-3',
        isDragging && 'ring-primary-300 relative z-10 shadow-lg ring-2',
      )}
    >
      {sortable ? (
        <button
          type="button"
          ref={setActivatorNodeRef}
          className={cn(
            'grid size-9 shrink-0 cursor-grab touch-none place-items-center rounded-md text-ink-400 hover:bg-ink-50 hover:text-ink-700 active:cursor-grabbing',
            focusRing,
          )}
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${label}`}
        >
          <Icon icon={GripVertical} size={18} />
        </button>
      ) : (
        <span aria-hidden="true" className="w-1" />
      )}
      <RowVisual summary={summary} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="line-clamp-2 text-[15px] font-semibold text-ink-900">{summary.title}</span>
        {summary.detail ? (
          <span className="truncate text-[13px] text-ink-500">{summary.detail}</span>
        ) : null}
      </div>
      <IconButton icon={Pencil} label={`Edit ${label}`} size={32} onClick={onEdit} />
      <IconButton icon={Trash2} label={`Delete ${label}`} size={32} onClick={onDelete} />
    </li>
  );
}

function RowVisual({ summary }: { summary: RowSummary }) {
  if (summary.imageUrl) {
    return (
      <img
        src={summary.imageUrl}
        alt=""
        className="size-10 shrink-0 rounded-md border border-subtle object-cover"
      />
    );
  }
  if (summary.swatch) {
    return (
      <span
        aria-hidden="true"
        className="size-10 shrink-0 rounded-md border border-subtle"
        style={{ backgroundColor: summary.swatch }}
      />
    );
  }
  if (summary.icon) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-md text-ink-700',
          summary.tone ? TONE_SWATCH[summary.tone] : 'bg-ink-50',
        )}
      >
        <Icon icon={iconFor(summary.icon)} size={18} />
      </span>
    );
  }
  return null;
}
