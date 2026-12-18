// Data hooks for the public API. Query keys: ['profile'], ['posts', params],
// ['posts', 'page', params], ['categories', section], ['post', slug], ['post', slug, 'related'].
import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';

import { postSlugParamsSchema } from '@my-portfolio/shared';
import type {
  CategoryWithCount,
  ListPostsQuery,
  PaginationMeta,
  PostCard,
  PostDetail,
  PublicProfile,
} from '@my-portfolio/shared';

import { ApiError, apiGet, apiGetPage } from '@/lib/api';
import {
  normalizeCategories,
  normalizeMeta,
  normalizePostDetail,
  normalizePosts,
  normalizeProfile,
} from '@/lib/normalize';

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
    queryFn: async ({ signal }) => {
      // Empty or unusable data is treated like a missing profile, so the page shows its
      // "not set up yet" state instead of crashing.
      const profile = normalizeProfile(await apiGet<unknown>('/profile', { signal }));
      if (!profile) throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Profile not found');
      return profile;
    },
  });
}

/** GET /api/v1/posts with filters. */
export function usePosts(params: PostsParams): UseQueryResult<PostCard[], ApiError> {
  return useQuery<PostCard[], ApiError>({
    queryKey: ['posts', params],
    queryFn: async ({ signal }) =>
      normalizePosts(await apiGet<unknown>(`/posts${toSearch(params)}`, { signal })),
  });
}

export interface PostsPage {
  posts: PostCard[];
  meta: PaginationMeta;
}

/** GET /api/v1/posts with filters, keeping `meta` for pagination. */
export function usePostsPage(params: PostsParams): UseQueryResult<PostsPage, ApiError> {
  return useQuery<PostsPage, ApiError>({
    queryKey: ['posts', 'page', params],
    queryFn: async ({ signal }) => {
      const { data, meta } = await apiGetPage<unknown>(`/posts${toSearch(params)}`, { signal });
      const posts = normalizePosts(data);
      return {
        posts,
        meta: normalizeMeta(meta, {
          page: params.page ?? 1,
          limit: params.limit ?? 12,
          count: posts.length,
        }),
      };
    },
  });
}

/** GET /api/v1/categories?section= */
export function useCategories(
  section: CategoryWithCount['section'],
): UseQueryResult<CategoryWithCount[], ApiError> {
  return useQuery<CategoryWithCount[], ApiError>({
    queryKey: ['categories', section],
    queryFn: async ({ signal }) =>
      normalizeCategories(await apiGet<unknown>(`/categories?section=${section}`, { signal })),
  });
}

/** The same slug rule the API applies (shared schema), so a malformed slug never hits the server. */
export function isValidSlug(slug: string | undefined): slug is string {
  return slug !== undefined && postSlugParamsSchema.shape.slug.safeParse(slug).success;
}

/** GET /api/v1/posts/:slug. Missing, draft or unusable → ApiError 404 POST_NOT_FOUND. */
export function usePost(slug: string | undefined): UseQueryResult<PostDetail, ApiError> {
  return useQuery<PostDetail, ApiError>({
    queryKey: ['post', slug],
    enabled: isValidSlug(slug),
    queryFn: async ({ signal }) => {
      const data = await apiGet<unknown>(`/posts/${encodeURIComponent(slug ?? '')}`, { signal });
      const post = normalizePostDetail(data);
      if (!post) throw new ApiError(404, 'POST_NOT_FOUND', 'Post not found');
      return post;
    },
  });
}

/** GET /api/v1/posts/:slug/related: up to 3 posts of the same type. */
export function useRelatedPosts(slug: string | undefined): UseQueryResult<PostCard[], ApiError> {
  return useQuery<PostCard[], ApiError>({
    queryKey: ['post', slug, 'related'],
    enabled: isValidSlug(slug),
    queryFn: async ({ signal }) =>
      normalizePosts(
        await apiGet<unknown>(`/posts/${encodeURIComponent(slug ?? '')}/related`, { signal }),
      ),
  });
}
