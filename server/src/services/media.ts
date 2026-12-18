// The admin media library (docs/api.md#media, docs/database.md#image-uploads-cloudinary).
// Facts about an image always come from Cloudinary's Admin API, never from the browser.
import { MEDIA_ALLOWED_FORMATS, MEDIA_MAX_BYTES } from '@my-portfolio/shared';
import type {
  CreateMediaInput,
  ListMediaQuery,
  MediaItem,
  MediaLibraryItem,
  MediaSignature,
  MediaUsage,
  PaginationMeta,
} from '@my-portfolio/shared';

import { env } from '../config/env.js';
import { Prisma } from '../generated/prisma/client.js';
import { AppError } from '../lib/app-error.js';
import { destroyAsset, getAsset, signUpload } from '../lib/cloudinary.js';
import { prisma } from '../lib/prisma.js';

const mediaItemSelect = {
  id: true,
  cloudinaryPublicId: true,
  secureUrl: true,
  width: true,
  height: true,
  format: true,
  bytes: true,
  altText: true,
  createdAt: true,
} satisfies Prisma.MediaSelect;

const mediaLibrarySelect = {
  ...mediaItemSelect,
  ownerPhotos: { select: { id: true } },
  postCovers: { select: { id: true, title: true }, orderBy: { id: 'asc' } },
  projectImages: { select: { id: true, name: true }, orderBy: { id: 'asc' } },
  postBlocks: { select: { post: { select: { id: true, title: true } } } },
} satisfies Prisma.MediaSelect;

type MediaItemRow = Prisma.MediaGetPayload<{ select: typeof mediaItemSelect }>;
type MediaLibraryRow = Prisma.MediaGetPayload<{ select: typeof mediaLibrarySelect }>;

const newestFirst = [
  { createdAt: 'desc' },
  { id: 'desc' },
] satisfies Prisma.MediaOrderByWithRelationInput[];

function toMediaItem(row: MediaItemRow): MediaItem {
  return {
    id: row.id,
    cloudinaryPublicId: row.cloudinaryPublicId,
    secureUrl: row.secureUrl,
    width: row.width,
    height: row.height,
    format: row.format,
    bytes: row.bytes,
    altText: row.altText,
    createdAt: row.createdAt.toISOString(),
  };
}

function toUsage(row: MediaLibraryRow): MediaUsage {
  // A post with several image blocks of the same image is listed once.
  const posts = new Map<number, string>();
  for (const block of row.postBlocks) posts.set(block.post.id, block.post.title);
  return {
    ownerPhoto: row.ownerPhotos.length > 0,
    postCovers: row.postCovers,
    projects: row.projectImages,
    postBlocks: [...posts].map(([postId, title]) => ({ postId, title })),
  };
}

function mediaNotFound(): AppError {
  return new AppError(404, 'MEDIA_NOT_FOUND', 'Image not found');
}

function rejectUpload(message: string): AppError {
  return new AppError(400, 'VALIDATION_ERROR', message);
}

function isInRootFolder(folder: string): boolean {
  const root = env.CLOUDINARY_ROOT_FOLDER;
  return folder === root || folder.startsWith(`${root}/`);
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

function isForeignKeyViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003';
}

/** Best-effort Cloudinary delete: the database is the source of truth, so a failure is logged. */
async function destroyQuietly(mediaId: number | null, publicId: string): Promise<void> {
  try {
    await destroyAsset(publicId);
  } catch (error) {
    console.error('Cloudinary delete failed', { mediaId, publicId }, error);
  }
}

export function createUploadSignature(): MediaSignature {
  return signUpload();
}

export async function listMedia(
  query: ListMediaQuery,
): Promise<{ items: MediaLibraryItem[]; meta: PaginationMeta }> {
  const { page, limit } = query;
  const [rows, total] = await Promise.all([
    prisma.media.findMany({
      select: mediaLibrarySelect,
      orderBy: newestFirst,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.media.count(),
  ]);

  return {
    items: rows.map((row) => ({ ...toMediaItem(row), usedIn: toUsage(row) })),
    meta: { page, limit, total },
  };
}

export async function createMedia({ publicId, altText }: CreateMediaInput): Promise<MediaItem> {
  const asset = await getAsset(publicId);
  if (!asset) throw mediaNotFound();

  // Never claim (or delete) an asset outside our folder, e.g. another project's images.
  if (!isInRootFolder(asset.folder)) {
    throw rejectUpload(`Only images in the "${env.CLOUDINARY_ROOT_FOLDER}" folder can be added`);
  }

  const format = asset.format === 'jpeg' ? 'jpg' : asset.format;
  const problem =
    asset.resourceType !== 'image'
      ? 'Only images can be uploaded'
      : !(MEDIA_ALLOWED_FORMATS as readonly string[]).includes(format)
        ? 'Images must be JPG, PNG, WebP or AVIF'
        : asset.bytes > MEDIA_MAX_BYTES
          ? 'Images must be 5 MB or smaller'
          : asset.width <= 0 || asset.height <= 0 || asset.bytes <= 0
            ? 'The image has no size'
            : null;

  if (problem) {
    // It was uploaded to our folder but can't be used: don't leave it behind.
    await destroyQuietly(null, asset.publicId);
    throw rejectUpload(problem);
  }

  try {
    const row = await prisma.media.create({
      data: {
        cloudinaryPublicId: asset.publicId,
        secureUrl: asset.secureUrl,
        width: asset.width,
        height: asset.height,
        format,
        bytes: asset.bytes,
        altText,
      },
      select: mediaItemSelect,
    });
    return toMediaItem(row);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(409, 'MEDIA_EXISTS', 'This image is already in the library');
    }
    throw error;
  }
}

export async function updateMediaAltText(id: number, altText: string): Promise<MediaItem> {
  const result = await prisma.media.updateMany({ where: { id }, data: { altText } });
  if (result.count === 0) throw mediaNotFound();
  const row = await prisma.media.findUniqueOrThrow({ where: { id }, select: mediaItemSelect });
  return toMediaItem(row);
}

function mediaInUse(titles: string[]): AppError {
  const list = titles.length > 0 ? titles.map((title) => `"${title}"`).join(', ') : 'a post';
  return new AppError(
    409,
    'MEDIA_IN_USE',
    `This image is used in ${list}. Remove it from those posts first.`,
  );
}

export async function deleteMedia(id: number): Promise<void> {
  let publicId: string;
  try {
    publicId = await prisma.$transaction(async (tx) => {
      const media = await tx.media.findUnique({
        where: { id },
        select: {
          cloudinaryPublicId: true,
          postBlocks: { select: { post: { select: { title: true } } } },
        },
      });
      if (!media) throw mediaNotFound();
      if (media.postBlocks.length > 0) {
        throw mediaInUse([...new Set(media.postBlocks.map((block) => block.post.title))]);
      }
      // Owner photo, covers and project images are cleared by ON DELETE SET NULL.
      await tx.media.delete({ where: { id } });
      return media.cloudinaryPublicId;
    });
  } catch (error) {
    // A block added between the check and the delete: the RESTRICT rule stops it.
    if (isForeignKeyViolation(error)) throw mediaInUse([]);
    throw error;
  }

  // Only after the database delete succeeded (docs/database.md#image-uploads-cloudinary).
  await destroyQuietly(id, publicId);
}
