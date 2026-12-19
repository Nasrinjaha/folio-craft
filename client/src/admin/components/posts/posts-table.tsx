import { Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import type { AdminPostListItem } from '@my-portfolio/shared';

import { Badge } from '@/components/core/badge';
import { IconButton } from '@/components/core/icon-button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { focusRing } from '@/lib/focus';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

import { SECTION_LABEL } from '../../hooks/use-categories';
import { postErrorMessage, useDeletePost, useSetPostStatus } from '../../hooks/use-admin-posts';
import { ConfirmDialog } from '../confirm-dialog';

const head = 'h-11 px-4 text-[13px] font-semibold text-ink-500';
const cell = 'px-4 py-3';

export interface PostsTableProps {
  posts: AdminPostListItem[];
}

/** Title, type, category, status, published date and featured, with row actions. */
export function PostsTable({ posts }: PostsTableProps) {
  const navigate = useNavigate();
  const setStatus = useSetPostStatus();
  const remove = useDeletePost();
  const [deleting, setDeleting] = useState<AdminPostListItem | null>(null);
  const busyId = setStatus.isPending ? setStatus.variables.post.id : null;

  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-subtle bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="border-subtle hover:bg-transparent">
              <TableHead className={head}>Title</TableHead>
              <TableHead className={head}>Type</TableHead>
              <TableHead className={head}>Category</TableHead>
              <TableHead className={head}>Status</TableHead>
              <TableHead className={head}>Published</TableHead>
              <TableHead className={head}>Featured</TableHead>
              <TableHead className={cn(head, 'text-right')}>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.map((post) => {
              const published = post.status === 'PUBLISHED';
              return (
                <TableRow key={post.id} className="border-subtle hover:bg-ink-50">
                  <TableCell className={cn(cell, 'max-w-[320px]')}>
                    <Link
                      to={String(post.id)}
                      className={cn(
                        'hover:text-primary-600 block truncate rounded text-[15px] font-semibold text-ink-900 hover:underline',
                        focusRing,
                      )}
                    >
                      {post.title}
                    </Link>
                    <span className="block truncate font-mono text-[12px] text-ink-400">
                      /{post.slug}
                    </span>
                  </TableCell>
                  <TableCell className={cn(cell, 'text-ink-700')}>
                    {SECTION_LABEL[post.postType]}
                  </TableCell>
                  <TableCell className={cn(cell, 'text-ink-700')}>{post.category.name}</TableCell>
                  <TableCell className={cell}>
                    <Badge tone={published ? 'blue' : 'outline'} size="sm">
                      {published ? 'Published' : 'Draft'}
                    </Badge>
                  </TableCell>
                  <TableCell className={cn(cell, 'whitespace-nowrap text-ink-700')}>
                    {post.publishedAt ? (
                      formatDate(post.publishedAt)
                    ) : (
                      <Dash label="Not published" />
                    )}
                  </TableCell>
                  <TableCell className={cn(cell, 'text-ink-700')}>
                    {post.isFeatured ? 'Yes' : <Dash label="No" />}
                  </TableCell>
                  <TableCell className={cell}>
                    <div className="flex justify-end gap-2">
                      <IconButton
                        icon={Pencil}
                        label={`Edit ${post.title}`}
                        size={32}
                        onClick={() => void navigate(String(post.id))}
                      />
                      <IconButton
                        icon={published ? EyeOff : Eye}
                        label={`${published ? 'Unpublish' : 'Publish'} ${post.title}`}
                        size={32}
                        disabled={busyId === post.id}
                        onClick={() =>
                          setStatus.mutate({ post, status: published ? 'DRAFT' : 'PUBLISHED' })
                        }
                      />
                      <IconButton
                        icon={Trash2}
                        label={`Delete ${post.title}`}
                        size={32}
                        onClick={() => {
                          remove.reset();
                          setDeleting(post);
                        }}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title="Delete this post?"
        confirmLabel="Delete post"
        pending={remove.isPending}
        error={remove.isError ? postErrorMessage(remove.error) : undefined}
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(
            { id: deleting.id, title: deleting.title },
            { onSuccess: () => setDeleting(null) },
          );
        }}
        description={
          deleting ? (
            <p>
              &ldquo;{deleting.title}&rdquo; and all its blocks will be removed. Its images stay in
              the media library. This can&apos;t be undone.
            </p>
          ) : null
        }
      />
    </>
  );
}

function Dash({ label }: { label: string }) {
  return (
    <span className="text-ink-400">
      <span aria-hidden="true">—</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
