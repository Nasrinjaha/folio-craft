// The admin media library on the client (docs/admin.md#media-library). Every call goes through
// adminRequest, so a 401 refreshes once and a dead session shows the password page.
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import type { MediaItem, MediaLibraryItem, MediaSignature, MediaUsage } from '@my-portfolio/shared';

import { ApiError } from '@/lib/api';

import { adminRequest, adminRequestPage } from '../lib/admin-api';
import { checkFile, uploadToCloudinary } from '../lib/cloudinary-upload';

export const mediaKey = ['admin', 'media'] as const;
const PAGE_SIZE = 24;

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

/** A message for an error line: server 4xx messages are safe to show, the rest is generic. */
export function mediaErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 400 && error.details?.[0]) return error.details[0].message;
    if (error.status >= 400 && error.status < 500 && error.message) return error.message;
    return GENERIC_MESSAGE;
  }
  if (error instanceof Error && error.message) return error.message;
  return GENERIC_MESSAGE;
}

/** True if anything references the image. */
export function isMediaUsed(usage: MediaUsage): boolean {
  return (
    usage.ownerPhoto ||
    usage.postCovers.length > 0 ||
    usage.projects.length > 0 ||
    usage.postBlocks.length > 0
  );
}

/** The library, newest first, 24 at a time ("Load more"). */
export function useMediaLibrary() {
  const query = useInfiniteQuery({
    queryKey: mediaKey,
    queryFn: ({ pageParam, signal }) =>
      adminRequestPage<MediaLibraryItem[]>(`/media?page=${pageParam}&limit=${PAGE_SIZE}`, {
        signal,
      }),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.meta && last.meta.page * last.meta.limit < last.meta.total
        ? last.meta.page + 1
        : undefined,
  });

  // New uploads shift the offset pages, so an image can appear on two pages: keep the first.
  const items = useMemo(() => {
    const seen = new Set<number>();
    const list: MediaLibraryItem[] = [];
    for (const page of query.data?.pages ?? []) {
      for (const item of page.data) {
        if (seen.has(item.id)) continue;
        seen.add(item.id);
        list.push(item);
      }
    }
    return list;
  }, [query.data]);

  return { ...query, items };
}

export type UploadMedia = (
  file: File,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
) => Promise<MediaItem>;

/** check → sign → upload to Cloudinary → save on the server. Rejects with a readable Error. */
export function useUploadMedia(): UploadMedia {
  const queryClient = useQueryClient();
  return useCallback<UploadMedia>(
    async (file, onProgress, signal) => {
      const problem = checkFile(file);
      if (problem) throw new Error(problem);
      const signature = await adminRequest<MediaSignature>('POST', '/media/sign', { signal });
      const publicId = await uploadToCloudinary(file, signature, onProgress, signal);
      const item = await adminRequest<MediaItem>('POST', '/media', { body: { publicId }, signal });
      void queryClient.invalidateQueries({ queryKey: mediaKey });
      return item;
    },
    [queryClient],
  );
}

export function useUpdateAltText() {
  const queryClient = useQueryClient();
  return useMutation<MediaItem, Error, { id: number; altText: string }>({
    mutationFn: ({ id, altText }) =>
      adminRequest<MediaItem>('PATCH', `/media/${id}`, { body: { altText } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: mediaKey }),
  });
}

export function useDeleteMedia() {
  const queryClient = useQueryClient();
  return useMutation<{ deleted: true }, Error, number>({
    mutationFn: (id) => adminRequest<{ deleted: true }>('DELETE', `/media/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: mediaKey }),
  });
}
