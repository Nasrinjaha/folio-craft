import type { ReactNode } from 'react';

import { Button } from '@/components/core/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  pending?: boolean;
  /** Keeps the confirm button disabled, e.g. while the action isn't allowed. */
  confirmDisabled?: boolean;
  /** Shown above the buttons, e.g. why a delete was refused. */
  error?: string;
}

/** Asks before a destructive action (docs/admin.md#ui-patterns: a confirm dialog before every delete). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  pending = false,
  confirmDisabled = false,
  error,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => (pending ? undefined : onOpenChange(next))}>
      <DialogContent className="sm:max-w-md" showCloseButton={false}>
        <DialogTitle className="text-[19px] font-bold tracking-snug text-ink-900">
          {title}
        </DialogTitle>
        <DialogDescription render={<div />} className="flex flex-col gap-2 text-sm text-ink-700">
          {description}
        </DialogDescription>
        {error ? (
          <p role="alert" className="text-[13px] text-error">
            {error}
          </p>
        ) : null}
        <DialogFooter className="mx-0 mb-0 border-0 bg-transparent p-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button
            variant="dark"
            size="sm"
            onClick={onConfirm}
            disabled={pending || confirmDisabled}
          >
            {pending ? 'Working…' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
