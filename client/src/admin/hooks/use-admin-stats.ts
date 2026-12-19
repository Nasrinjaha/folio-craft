// The admin dashboard's numbers (docs/admin.md#dashboard). Post and subscriber changes invalidate
// this key, so the dashboard is current when the owner comes back to it.
import { useQuery } from '@tanstack/react-query';

import type { AdminStats } from '@my-portfolio/shared';

import { adminRequest } from '../lib/admin-api';

export const statsKey = ['admin', 'stats'] as const;

export function useAdminStats() {
  return useQuery({
    queryKey: statsKey,
    queryFn: ({ signal }) => adminRequest<AdminStats>('GET', '/stats', { signal }),
  });
}
