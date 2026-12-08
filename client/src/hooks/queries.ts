// Data hooks for the public API. Query keys: ['profile'], ['posts', params].
import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';

import type { ListPostsQuery, PostCard, PublicProfile } from '@my-portfolio/shared';

import { apiGet } from '@/lib/api';
import type { ApiError } from '@/lib/api';

export type PostsParams = Partial<ListPostsQuery>;

function toSearch(params: PostsParams): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

/** GET /api/v1/profile */
export function useProfile(): UseQueryResult<PublicProfile, ApiError> {
  return useQuery<PublicProfile, ApiError>({
    queryKey: ['profile'],
    queryFn: ({ signal }) => apiGet<PublicProfile>('/profile', { signal }),
  });
}

/** GET /api/v1/posts with filters. */
export function usePosts(params: PostsParams): UseQueryResult<PostCard[], ApiError> {
  return useQuery<PostCard[], ApiError>({
    queryKey: ['posts', params],
    queryFn: ({ signal }) => apiGet<PostCard[]>(`/posts${toSearch(params)}`, { signal }),
  });
}
