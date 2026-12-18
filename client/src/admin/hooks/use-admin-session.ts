// The admin session on the client: who is logged in (GET /admin/auth/me), login and logout.
// `null` means logged out. The client check only picks which UI to show; the server authorises
// every request (docs/admin.md#access).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import type { AuthOwner, AuthResult, LoginInput } from '@my-portfolio/shared';

import { ApiError } from '@/lib/api';

import { adminRequest, onSessionExpired } from '../lib/admin-api';

export const adminMeKey = ['admin', 'me'] as const;

/** Drops every cached admin query and marks the owner as logged out. */
function clearAdminState(queryClient: QueryClient): void {
  queryClient.removeQueries({
    queryKey: ['admin'],
    predicate: (query) => query.queryKey[1] !== 'me',
  });
  queryClient.setQueryData<AuthOwner | null>(adminMeKey, null);
}

export function useAdminSession() {
  return useQuery<AuthOwner | null>({
    queryKey: adminMeKey,
    queryFn: async ({ signal }) => {
      try {
        return (await adminRequest<AuthResult>('GET', '/auth/me', { signal })).owner;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
  });
}

/** Shows the password page as soon as any admin request finds the session gone. */
export function useSessionExpiredHandler(): void {
  const queryClient = useQueryClient();
  useEffect(() => onSessionExpired(() => clearAdminState(queryClient)), [queryClient]);
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation<AuthResult, Error, LoginInput>({
    mutationFn: (input) => adminRequest<AuthResult>('POST', '/auth/login', { body: input }),
    onSuccess: ({ owner }) => {
      queryClient.setQueryData<AuthOwner | null>(adminMeKey, owner);
    },
  });
}

/** Logs out on the server, then clears the client state. A 401 means already logged out. */
export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, void>({
    mutationFn: async () => {
      try {
        await adminRequest('POST', '/auth/logout');
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) throw error;
      }
    },
    onSuccess: () => clearAdminState(queryClient),
  });
}
