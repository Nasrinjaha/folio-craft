// Admin category management on the client (docs/admin.md#categories). Every change shows a
// top-right toast: success, or the same clear message the form or dialog shows inline.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import type { AdminCategory, CreateCategoryInput, PostType } from '@my-portfolio/shared';

import { ApiError } from '@/lib/api';

import { adminRequest } from '../lib/admin-api';

export const categoriesKey = ['admin', 'categories'] as const;

export const SECTION_LABEL: Record<PostType, string> = { BLOG: 'Blog', JOURNAL: 'Journal' };

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

/** A message for an error line or toast: server 4xx messages are safe, the rest is generic. */
export function categoryErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.details?.[0]) return error.details[0].message;
    if (error.status >= 400 && error.status < 500 && error.message) return error.message;
  }
  return GENERIC_MESSAGE;
}

function toastError(title: string, error: unknown): void {
  toast.error(title, { description: categoryErrorMessage(error) });
}

export function useAdminCategories(section: PostType) {
  return useQuery({
    queryKey: [...categoriesKey, section],
    queryFn: ({ signal }) =>
      adminRequest<AdminCategory[]>('GET', `/categories?section=${section}`, { signal }),
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation<AdminCategory, Error, CreateCategoryInput>({
    mutationFn: (input) => adminRequest<AdminCategory>('POST', '/categories', { body: input }),
    onSuccess: (category) => {
      toast.success('Category added', { description: category.name });
      return queryClient.invalidateQueries({ queryKey: categoriesKey });
    },
    onError: (error) => toastError("Couldn't add the category", error),
  });
}

export function useRenameCategory() {
  const queryClient = useQueryClient();
  return useMutation<AdminCategory, Error, { id: number; name: string }>({
    mutationFn: ({ id, name }) =>
      adminRequest<AdminCategory>('PATCH', `/categories/${id}`, { body: { name } }),
    onSuccess: (category) => {
      toast.success('Category renamed', { description: category.name });
      return queryClient.invalidateQueries({ queryKey: categoriesKey });
    },
    onError: (error) => {
      toastError("Couldn't rename the category", error);
      // Gone already (deleted elsewhere): show the current list.
      if (error instanceof ApiError && error.status === 404) {
        void queryClient.invalidateQueries({ queryKey: categoriesKey });
      }
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation<{ deleted: true }, Error, AdminCategory>({
    mutationFn: (category) =>
      adminRequest<{ deleted: true }>('DELETE', `/categories/${category.id}`),
    onSuccess: (_result, category) => {
      toast.success('Category deleted', { description: category.name });
      return queryClient.invalidateQueries({ queryKey: categoriesKey });
    },
    onError: (error) => {
      toastError("Couldn't delete the category", error);
      // Counts may be stale (409) or the row gone (404): refresh them.
      void queryClient.invalidateQueries({ queryKey: categoriesKey });
    },
  });
}
