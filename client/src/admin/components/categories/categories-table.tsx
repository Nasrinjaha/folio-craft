import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';

import type { AdminCategory } from '@my-portfolio/shared';

import { IconButton } from '@/components/core/icon-button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { categoryErrorMessage, useDeleteCategory } from '../../hooks/use-categories';
import { ConfirmDialog } from '../confirm-dialog';

function postsLabel(count: number): string {
  return `${count} ${count === 1 ? 'post' : 'posts'}`;
}

export interface CategoriesTableProps {
  categories: AdminCategory[];
  onRename: (category: AdminCategory) => void;
}

/** Name, post count (drafts included) and row actions. Delete asks first. */
export function CategoriesTable({ categories, onRename }: CategoriesTableProps) {
  const remove = useDeleteCategory();
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);
  const inUse = (deleting?.postCount ?? 0) > 0;

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-subtle bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="border-subtle hover:bg-transparent">
              <TableHead className="h-11 px-5 text-[13px] font-semibold text-ink-500">
                Name
              </TableHead>
              <TableHead className="h-11 w-32 px-5 text-[13px] font-semibold text-ink-500">
                Posts
              </TableHead>
              <TableHead className="h-11 w-28 px-5 text-right text-[13px] font-semibold text-ink-500">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((category) => (
              <TableRow key={category.id} className="border-subtle hover:bg-ink-50">
                <TableCell className="px-5 py-3 text-[15px] font-semibold text-ink-900">
                  {category.name}
                </TableCell>
                <TableCell
                  className={
                    category.postCount === 0 ? 'px-5 py-3 text-ink-400' : 'px-5 py-3 text-ink-700'
                  }
                >
                  {postsLabel(category.postCount)}
                </TableCell>
                <TableCell className="px-5 py-3">
                  <div className="flex justify-end gap-2">
                    <IconButton
                      icon={Pencil}
                      label={`Rename ${category.name}`}
                      size={32}
                      onClick={() => onRename(category)}
                    />
                    <IconButton
                      icon={Trash2}
                      label={`Delete ${category.name}`}
                      size={32}
                      onClick={() => {
                        remove.reset();
                        setDeleting(category);
                      }}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={inUse ? "This category can't be deleted yet" : 'Delete this category?'}
        confirmLabel="Delete"
        confirmDisabled={inUse}
        pending={remove.isPending}
        error={remove.isError ? categoryErrorMessage(remove.error) : undefined}
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting, { onSuccess: () => setDeleting(null) });
        }}
        description={
          deleting ? (
            inUse ? (
              <p>
                {postsLabel(deleting.postCount)} (drafts included) use &ldquo;{deleting.name}
                &rdquo;. Move them to another category or delete them first.
              </p>
            ) : (
              <p>&ldquo;{deleting.name}&rdquo; will be removed. This can&apos;t be undone.</p>
            )
          ) : null
        }
      />
    </>
  );
}
