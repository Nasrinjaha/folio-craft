import { useState } from 'react';
import type { FormEvent } from 'react';

import { CATEGORY_NAME_MAX, categoryNameSchema } from '@my-portfolio/shared';
import type { AdminCategory, PostType } from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import { Input } from '@/components/forms/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';

import {
  categoryErrorMessage,
  SECTION_LABEL,
  useCreateCategory,
  useRenameCategory,
} from '../../hooks/use-categories';

export interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The section a new category goes in; ignored when renaming. */
  section: PostType;
  /** Rename this category; omit to add a new one. */
  category?: AdminCategory | null;
}

/** Add a category to the current section, or rename one. The section itself never changes. */
export function CategoryFormDialog({
  open,
  onOpenChange,
  section,
  category,
}: CategoryFormDialogProps) {
  const renaming = Boolean(category);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" showCloseButton={false}>
        <DialogTitle className="text-[19px] font-bold tracking-snug text-ink-900">
          {renaming ? 'Rename category' : `Add a ${SECTION_LABEL[section]} category`}
        </DialogTitle>
        {/* Mounted only while open, so the form starts fresh each time. */}
        {open ? (
          <CategoryForm
            key={category?.id ?? 'new'}
            section={category?.section ?? section}
            category={category ?? null}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function CategoryForm({
  section,
  category,
  onDone,
}: {
  section: PostType;
  category: AdminCategory | null;
  onDone: () => void;
}) {
  const create = useCreateCategory();
  const rename = useRenameCategory();
  const pending = create.isPending || rename.isPending;
  const [name, setName] = useState(category?.name ?? '');
  const [error, setError] = useState<string>();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = categoryNameSchema.safeParse(name);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    if (category && parsed.data === category.name) {
      onDone();
      return;
    }
    setError(undefined);
    const callbacks = {
      onSuccess: onDone,
      onError: (failure: Error) => setError(categoryErrorMessage(failure)),
    };
    if (category) rename.mutate({ id: category.id, name: parsed.data }, callbacks);
    else create.mutate({ name: parsed.data, section }, callbacks);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      <DialogDescription className="text-sm text-ink-500">
        {category
          ? `Section: ${SECTION_LABEL[section]}. It can't be changed, because every post must match its category's section.`
          : `It will appear in the ${SECTION_LABEL[section]} filters once a published post uses it.`}
      </DialogDescription>
      <Input
        label="Name"
        name="name"
        value={name}
        maxLength={CATEGORY_NAME_MAX}
        autoFocus
        autoComplete="off"
        onChange={(event) => setName(event.target.value)}
        error={error}
      />
      <DialogFooter className="mx-0 mb-0 border-0 bg-transparent p-0">
        <Button variant="secondary" size="sm" onClick={onDone} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? 'Saving…' : category ? 'Save' : 'Add category'}
        </Button>
      </DialogFooter>
    </form>
  );
}
