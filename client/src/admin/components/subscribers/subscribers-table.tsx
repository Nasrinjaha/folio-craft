import { UserCheck, UserX } from 'lucide-react';

import type { AdminSubscriber } from '@my-portfolio/shared';

import { Badge } from '@/components/core/badge';
import { Button } from '@/components/core/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

import { SOURCE_LABEL, useSetSubscriberActive } from '../../hooks/use-admin-subscribers';

const head = 'h-11 px-4 text-[13px] font-semibold text-ink-500';
const cell = 'px-4 py-3';

export interface SubscribersTableProps {
  subscribers: AdminSubscriber[];
}

/**
 * Email, source, sign-up date and status, with Deactivate / Reactivate. No confirm dialog: the
 * action is reversible and nothing is deleted.
 */
export function SubscribersTable({ subscribers }: SubscribersTableProps) {
  const setActive = useSetSubscriberActive();
  const busyId = setActive.isPending ? setActive.variables.id : null;

  return (
    <div className="overflow-x-auto rounded-xl border border-subtle bg-white shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="border-subtle hover:bg-transparent">
            <TableHead className={head}>Email</TableHead>
            <TableHead className={head}>Source</TableHead>
            <TableHead className={head}>Signed up</TableHead>
            <TableHead className={head}>Status</TableHead>
            <TableHead className={cn(head, 'text-right')}>
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {subscribers.map((subscriber) => (
            <TableRow key={subscriber.id} className="border-subtle hover:bg-ink-50">
              <TableCell
                className={cn(
                  cell,
                  'max-w-[360px] truncate text-[15px] font-semibold',
                  subscriber.isActive ? 'text-ink-900' : 'text-ink-500',
                )}
              >
                {subscriber.email}
              </TableCell>
              <TableCell className={cn(cell, 'text-ink-700')}>
                {SOURCE_LABEL[subscriber.source]}
              </TableCell>
              <TableCell className={cn(cell, 'whitespace-nowrap text-ink-700')}>
                <time dateTime={subscriber.subscribedAt}>
                  {formatDate(subscriber.subscribedAt.slice(0, 10))}
                </time>
              </TableCell>
              <TableCell className={cell}>
                <Badge tone={subscriber.isActive ? 'blue' : 'outline'} size="sm">
                  {subscriber.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </TableCell>
              <TableCell className={cell}>
                <div className="flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    iconLeft={subscriber.isActive ? UserX : UserCheck}
                    disabled={busyId === subscriber.id}
                    aria-label={`${subscriber.isActive ? 'Deactivate' : 'Reactivate'} ${subscriber.email}`}
                    onClick={() =>
                      setActive.mutate({ id: subscriber.id, isActive: !subscriber.isActive })
                    }
                  >
                    {subscriber.isActive ? 'Deactivate' : 'Reactivate'}
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
