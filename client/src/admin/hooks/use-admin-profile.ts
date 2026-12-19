// Admin profile and profile lists on the client (docs/admin.md#profile). Every change shows a
// top-right toast and also refreshes the public profile, so the site shows it straight away.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import type {
  AdminProfile,
  ProfileListItems,
  ProfileListName,
  UpdateProfileInput,
} from '@my-portfolio/shared';

import { ApiError } from '@/lib/api';

import { adminRequest } from '../lib/admin-api';

export const adminProfileKey = ['admin', 'profile'] as const;

export function profileListKey(name: ProfileListName) {
  return ['admin', 'profile-list', name] as const;
}

// The public profile query (hooks/queries.ts).
const publicProfileKey = ['profile'] as const;

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

/** A message for an error line or toast: server 4xx messages are safe, the rest is generic. */
export function profileErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.details?.[0]) return error.details[0].message;
    if (error.status >= 400 && error.status < 500 && error.message) return error.message;
  }
  return GENERIC_MESSAGE;
}

function toastError(title: string, error: unknown): void {
  toast.error(title, { description: profileErrorMessage(error) });
}

function refreshPublicProfile(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: publicProfileKey });
}

// ─── Profile fields ─────────────────────────────────────

export function useAdminProfile() {
  return useQuery({
    queryKey: adminProfileKey,
    queryFn: ({ signal }) => adminRequest<AdminProfile>('GET', '/profile', { signal }),
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation<AdminProfile, Error, UpdateProfileInput>({
    mutationFn: (input) => adminRequest<AdminProfile>('PATCH', '/profile', { body: input }),
    onSuccess: (profile) => {
      toast.success('Profile saved');
      queryClient.setQueryData(adminProfileKey, profile);
      refreshPublicProfile(queryClient);
    },
    // Field errors are shown inline by the form; the toast says the save failed.
    onError: (error) => toastError("Couldn't save the profile", error),
  });
}

// ─── Profile lists ──────────────────────────────────────

type Item<N extends ProfileListName> = ProfileListItems[N];

export function useProfileList<N extends ProfileListName>(name: N) {
  return useQuery({
    queryKey: profileListKey(name),
    queryFn: ({ signal }) => adminRequest<Item<N>[]>('GET', `/${name}`, { signal }),
  });
}

/** Add or edit one item: `id` set means PATCH, otherwise POST. `label` names it in toasts. */
export function useSaveListItem<N extends ProfileListName>(name: N, label: string) {
  const queryClient = useQueryClient();
  return useMutation<Item<N>, Error, { id?: number; body: object }>({
    mutationFn: ({ id, body }) =>
      id === undefined
        ? adminRequest<Item<N>>('POST', `/${name}`, { body })
        : adminRequest<Item<N>>('PATCH', `/${name}/${id}`, { body }),
    onSuccess: (_item, { id }) => {
      toast.success(id === undefined ? `${capitalize(label)} added` : `${capitalize(label)} saved`);
      refreshPublicProfile(queryClient);
      return queryClient.invalidateQueries({ queryKey: profileListKey(name) });
    },
    onError: (error, { id }) => {
      toastError(
        id === undefined ? `Couldn't add the ${label}` : `Couldn't save the ${label}`,
        error,
      );
      // Deleted in another tab: show the current list.
      if (error instanceof ApiError && error.status === 404) {
        void queryClient.invalidateQueries({ queryKey: profileListKey(name) });
      }
    },
  });
}

export function useDeleteListItem<N extends ProfileListName>(name: N, label: string) {
  const queryClient = useQueryClient();
  return useMutation<{ deleted: true }, Error, number>({
    mutationFn: (id) => adminRequest<{ deleted: true }>('DELETE', `/${name}/${id}`),
    onSuccess: () => {
      toast.success(`${capitalize(label)} deleted`);
      refreshPublicProfile(queryClient);
      return queryClient.invalidateQueries({ queryKey: profileListKey(name) });
    },
    onError: (error) => {
      toastError(`Couldn't delete the ${label}`, error);
      void queryClient.invalidateQueries({ queryKey: profileListKey(name) });
    },
  });
}

/** Saves a new order. The list moves at once and moves back if the save fails. */
export function useReorderList<N extends ProfileListName>(name: N) {
  const queryClient = useQueryClient();
  const key = profileListKey(name);
  return useMutation<Item<N>[], Error, number[], { previous: Item<N>[] | undefined }>({
    mutationFn: (ids) => adminRequest<Item<N>[]>('PUT', `/${name}/order`, { body: { ids } }),
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Item<N>[]>(key);
      if (previous) {
        const byId = new Map(previous.map((item) => [item.id, item]));
        const next = ids.map((id) => byId.get(id)).filter((item) => item !== undefined);
        queryClient.setQueryData(key, next);
      }
      return { previous };
    },
    onSuccess: (items) => {
      queryClient.setQueryData(key, items);
      refreshPublicProfile(queryClient);
    },
    onError: (error, _ids, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      toastError("Couldn't save the new order", error);
      // 409: the list changed elsewhere, so load the current one.
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
