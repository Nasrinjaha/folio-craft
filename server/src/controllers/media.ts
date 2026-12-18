// Admin media routes. `validate` has already replaced req.query / req.params / req.body with
// parsed values.
import type { Request, Response } from 'express';

import type {
  ApiSuccess,
  CreateMediaInput,
  ListMediaQuery,
  MediaIdParams,
  MediaItem,
  MediaLibraryItem,
  MediaSignature,
  UpdateMediaInput,
} from '@my-portfolio/shared';

import {
  createMedia,
  createUploadSignature,
  deleteMedia as removeMedia,
  listMedia,
  updateMediaAltText,
} from '../services/media.js';

// POST /api/v1/admin/media/sign
export function postSign(_req: Request, res: Response<ApiSuccess<MediaSignature>>): void {
  // Never cached: each upload gets a fresh signature.
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data: createUploadSignature() });
}

// GET /api/v1/admin/media
export async function getMediaList(
  req: Request,
  res: Response<ApiSuccess<MediaLibraryItem[]>>,
): Promise<void> {
  const { items, meta } = await listMedia(req.query as unknown as ListMediaQuery);
  res.json({ success: true, data: items, meta });
}

// POST /api/v1/admin/media
export async function postMedia(req: Request, res: Response<ApiSuccess<MediaItem>>): Promise<void> {
  const media = await createMedia(req.body as CreateMediaInput);
  res.status(201).json({ success: true, data: media });
}

// PATCH /api/v1/admin/media/:id
export async function patchMedia(
  req: Request,
  res: Response<ApiSuccess<MediaItem>>,
): Promise<void> {
  const { id } = req.params as unknown as MediaIdParams;
  const { altText } = req.body as UpdateMediaInput;
  res.json({ success: true, data: await updateMediaAltText(id, altText) });
}

// DELETE /api/v1/admin/media/:id
export async function deleteMedia(
  req: Request,
  res: Response<ApiSuccess<{ deleted: true }>>,
): Promise<void> {
  const { id } = req.params as unknown as MediaIdParams;
  await removeMedia(id);
  res.json({ success: true, data: { deleted: true } });
}
