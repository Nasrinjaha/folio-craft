// Admin post management on the client (docs/admin.md#posts). Every change shows a top-right
// toast; server field errors are also mapped onto the editor's fields.
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { toast } from 'sonner';

import type {
  AdminPostDetail,
  AdminPostListItem,
  CreatePostInput,
  ListAdminPostsQuery,
  PostStatus,
  UpdatePostInput,
} from '@my-portfolio/shared';

import { ApiError } from '@/lib/api';

import { adminRequest, adminRequestPage } from '../lib/admin-api';
import { statsKey } from './use-admin-stats';
import { categoriesKey } from './use-categories';
import { mediaKey } from './use-media';

export const postsKey = ['admin', 'posts'] as const;

export type PostListFilters = Partial<Omit<ListAdminPostsQuery, 'limit'>>;

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

/** A message for a toast or error line: server 4xx messages are safe, the rest is generic. */
export function postErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.details?.[0]) return error.details[0].message;
    if (error.status >= 400 && error.status < 500 && error.message) return error.message;
  }
  return GENERIC_MESSAGE;
}

/**
 * Puts the server's field errors (400 details, 409 SLUG_TAKEN) next to their fields.
 * Returns true if at least one field got a message.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
): boolean {
  if (!(error instanceof ApiError) || !error.details) return false;
  let applied = false;
  for (const issue of error.details) {
    if (issue.path.length === 0) continue;
    setError(issue.path.join('.') as Path<T>, { type: 'server', message: issue.message });
    applied = true;
  }
  return applied;
}

function toastError(title: string, error: unknown): void {
  toast.error(title, { description: postErrorMessage(error) });
}

function listPath(filters: PostListFilters): string {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.type) params.set('type', filters.type);
  if (filters.categoryId) params.set('categoryId', String(filters.categoryId));
  if (filters.q) params.set('q', filters.q);
  if (filters.page && filters.page > 1) params.set('page', String(filters.page));
  const query = params.toString();
  return query ? `/posts?${query}` : '/posts';
}

export function useAdminPosts(filters: PostListFilters) {
  return useQuery({
    queryKey: [...postsKey, 'list', filters],
    queryFn: ({ signal }) => adminRequestPage<AdminPostListItem[]>(listPath(filters), { signal }),
    placeholderData: keepPreviousData,
  });
}

export function useAdminPost(id: number | null) {
  return useQuery({
    queryKey: [...postsKey, 'detail', id],
    queryFn: ({ signal }) => adminRequest<AdminPostDetail>('GET', `/posts/${id}`, { signal }),
    enabled: id !== null,
    // A missing post won't appear by retrying.
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2,
  });
}

/** After any write: lists, category counts, image usage and dashboard counts may all have changed. */
function useInvalidateAfterWrite() {
  const queryClient = useQueryClient();
  return (post?: AdminPostDetail) => {
    if (post) queryClient.setQueryData([...postsKey, 'detail', post.id], post);
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: [...postsKey, 'list'] }),
      queryClient.invalidateQueries({ queryKey: categoriesKey }),
      queryClient.invalidateQueries({ queryKey: mediaKey }),
      queryClient.invalidateQueries({ queryKey: statsKey }),
    ]);
  };
}

export function useCreatePost() {
  const invalidate = useInvalidateAfterWrite();
  return useMutation<AdminPostDetail, Error, CreatePostInput>({
    mutationFn: (input) => adminRequest<AdminPostDetail>('POST', '/posts', { body: input }),
    onSuccess: (post) => invalidate(post),
  });
}

export function useUpdatePost() {
  const invalidate = useInvalidateAfterWrite();
  return useMutation<AdminPostDetail, Error, { id: number; input: UpdatePostInput }>({
    mutationFn: ({ id, input }) =>
      adminRequest<AdminPostDetail>('PATCH', `/posts/${id}`, { body: input }),
    onSuccess: (post) => invalidate(post),
  });
}

const STATUS_TOAST: Record<PostStatus, { done: string; failed: string }> = {
  PUBLISHED: { done: 'Post published', failed: "Couldn't publish the post" },
  DRAFT: { done: 'Post unpublished', failed: "Couldn't unpublish the post" },
};

/** Publish or unpublish from the posts table (the editor sends its fields along instead). */
export function useSetPostStatus() {
  const invalidate = useInvalidateAfterWrite();
  return useMutation<AdminPostDetail, Error, { post: AdminPostListItem; status: PostStatus }>({
    mutationFn: ({ post, status }) =>
      adminRequest<AdminPostDetail>('PATCH', `/posts/${post.id}`, { body: { status } }),
    onSuccess: (post, { status }) => {
      toast.success(STATUS_TOAST[status].done, { description: post.title });
      return invalidate(post);
    },
    onError: (error, { status }) => toastError(STATUS_TOAST[status].failed, error),
  });
}

export function useDeletePost() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateAfterWrite();
  return useMutation<{ deleted: true }, Error, { id: number; title: string }>({
    mutationFn: ({ id }) => adminRequest<{ deleted: true }>('DELETE', `/posts/${id}`),
    onSuccess: (_result, { id, title }) => {
      toast.success('Post deleted', { description: title });
      queryClient.removeQueries({ queryKey: [...postsKey, 'detail', id] });
      return invalidate();
    },
    onError: (error) => {
      toastError("Couldn't delete the post", error);
      void queryClient.invalidateQueries({ queryKey: [...postsKey, 'list'] });
    },
  });
}
