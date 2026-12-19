import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import type { FieldValues } from 'react-hook-form';
import type { z } from 'zod';

import { profileListSchemas } from '@my-portfolio/shared';
import type { ProfileListItems, ProfileListName } from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';

import { applyServerErrors } from '../../hooks/use-admin-posts';
import { profileErrorMessage, useSaveListItem } from '../../hooks/use-admin-profile';
import type { ListUiConfig } from '../../lib/profile-lists';

export interface ItemDialogProps<N extends ProfileListName> {
  config: ListUiConfig<N>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this item; omit to add a new one. */
  item?: ProfileListItems[N] | null;
}

/** Add or edit one item of any profile list, with that list's fields and schema. */
export function ItemDialog<N extends ProfileListName>({
  config,
  open,
  onOpenChange,
  item,
}: ItemDialogProps<N>) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-lg" showCloseButton={false}>
        <DialogTitle className="text-[19px] font-bold tracking-snug text-ink-900">
          {item ? `Edit ${config.itemLabel}` : `Add a ${config.itemLabel}`}
        </DialogTitle>
        {/* Mounted only while open, so the form starts fresh each time. */}
        {open ? (
          <ItemForm
            key={item?.id ?? 'new'}
            config={config}
            item={item ?? undefined}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ItemForm<N extends ProfileListName>({
  config,
  item,
  onDone,
}: {
  config: ListUiConfig<N>;
  item: ProfileListItems[N] | undefined;
  onDone: () => void;
}) {
  const save = useSaveListItem(config.name, config.itemLabel);
  const [formError, setFormError] = useState<string>();
  // The create schema checks the whole item; an edit sends every field too, as a PATCH.
  // Each list's schema matches its own Fields, so the form is typed loosely here.
  const schema = profileListSchemas[config.name].create as unknown as z.ZodType<
    FieldValues,
    FieldValues
  >;
  const form = useForm<FieldValues, unknown, FieldValues>({
    resolver: zodResolver(schema),
    defaultValues: item ? config.toValues(item) : config.defaults(),
  });
  const { Fields } = config;

  const onSubmit = form.handleSubmit((values) => {
    if (item && !form.formState.isDirty) {
      onDone();
      return;
    }
    setFormError(undefined);
    save.mutate(
      { id: item?.id, body: values },
      {
        onSuccess: onDone,
        onError: (error) => {
          if (!applyServerErrors(error, form.setError)) setFormError(profileErrorMessage(error));
        },
      },
    );
  });

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <DialogDescription className="text-sm text-ink-500">{config.description}</DialogDescription>
        <Fields item={item} />
        {formError ? (
          <p role="alert" className="text-[13px] text-error">
            {formError}
          </p>
        ) : null}
        <DialogFooter className="mx-0 mb-0 border-0 bg-transparent p-0">
          <Button variant="secondary" size="sm" onClick={onDone} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : item ? 'Save' : `Add ${config.itemLabel}`}
          </Button>
        </DialogFooter>
      </form>
    </FormProvider>
  );
}
