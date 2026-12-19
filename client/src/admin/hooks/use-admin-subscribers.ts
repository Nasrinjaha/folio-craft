// Admin subscribers on the client (docs/admin.md#subscribers): the filtered list with counts,
// deactivate / reactivate, and the CSV export.
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import type { AdminSubscriber, SubscriberSource, SubscribersMeta } from '@my-portfolio/shared';

import { ApiError } from '@/lib/api';

import { adminDownload, adminRequest, adminRequestPage } from '../lib/admin-api';
import { statsKey } from './use-admin-stats';

export const subscribersKey = ['admin', 'subscribers'] as const;

/** The page the sign-up form was on. */
export const SOURCE_LABEL: Record<SubscriberSource, string> = {
  BLOG: 'Blog',
  POST: 'Post',
  ABOUT: 'About',
};

export interface SubscriberListFilters {
  q?: string;
  active?: boolean;
  source?: SubscriberSource;
  page?: number;
}

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

export function subscriberErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.details?.[0]) return error.details[0].message;
    if (error.status >= 400 && error.status < 500 && error.message) return error.message;
  }
  return GENERIC_MESSAGE;
}

/** The query string for the list (with `page`) or the export (without). */
export function subscriberQuery(filters: SubscriberListFilters, withPage: boolean): string {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.active !== undefined) params.set('active', String(filters.active));
  if (filters.source) params.set('source', filters.source);
  if (withPage && filters.page && filters.page > 1) params.set('page', String(filters.page));
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function useAdminSubscribers(filters: SubscriberListFilters) {
  return useQuery({
    queryKey: [...subscribersKey, filters],
    queryFn: ({ signal }) =>
      adminRequestPage<AdminSubscriber[], SubscribersMeta>(
        `/subscribers${subscriberQuery(filters, true)}`,
        { signal },
      ),
    // Keep the current page on screen while the next filter or page loads.
    placeholderData: keepPreviousData,
  });
}

export function useSetSubscriberActive() {
  const queryClient = useQueryClient();
  return useMutation<AdminSubscriber, Error, { id: number; isActive: boolean }>({
    mutationFn: ({ id, isActive }) =>
      adminRequest<AdminSubscriber>('PATCH', `/subscribers/${id}`, { body: { isActive } }),
    onSuccess: (subscriber) => {
      toast.success(subscriber.isActive ? 'Subscriber reactivated' : 'Subscriber deactivated', {
        description: subscriber.email,
      });
      void queryClient.invalidateQueries({ queryKey: statsKey });
      return queryClient.invalidateQueries({ queryKey: subscribersKey });
    },
    onError: (error, { isActive }) => {
      toast.error(
        isActive ? "Couldn't reactivate the subscriber" : "Couldn't deactivate the subscriber",
        { description: subscriberErrorMessage(error) },
      );
      void queryClient.invalidateQueries({ queryKey: subscribersKey });
    },
  });
}

/** Downloads the CSV for the current filters (every page, not just the one on screen). */
export function useExportSubscribers() {
  return useMutation<void, Error, SubscriberListFilters>({
    mutationFn: async (filters) => {
      const { blob, filename } = await adminDownload(
        `/subscribers/export${subscriberQuery(filters, false)}`,
        'subscribers.csv',
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      // Give the browser a moment to start the download before the URL goes away.
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    },
    onError: (error) =>
      toast.error("Couldn't export the subscribers", {
        description: subscriberErrorMessage(error),
      }),
  });
}
