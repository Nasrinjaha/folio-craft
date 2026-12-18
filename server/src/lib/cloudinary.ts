// The only place that talks to Cloudinary (docs/database.md#image-uploads-cloudinary).
// CLOUDINARY_API_SECRET is used here and never returned to the browser.
import { v2 as cloudinary } from 'cloudinary';

import { MEDIA_ALLOWED_FORMATS } from '@my-portfolio/shared';
import type { MediaSignature } from '@my-portfolio/shared';

import { env } from '../config/env.js';

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

const ALLOWED_FORMATS = MEDIA_ALLOWED_FORMATS.join(',');

/** A fresh upload signature (valid for one hour from `timestamp`) for the root folder only. */
export function signUpload(): MediaSignature {
  const timestamp = Math.round(Date.now() / 1000);
  const folder = env.CLOUDINARY_ROOT_FOLDER;
  // Sign every parameter the browser sends, so it can't pick another folder or format.
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder, allowed_formats: ALLOWED_FORMATS },
    env.CLOUDINARY_API_SECRET,
  );
  return {
    signature,
    timestamp,
    folder,
    apiKey: env.CLOUDINARY_API_KEY,
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    allowedFormats: ALLOWED_FORMATS,
  };
}

/** The asset's facts as Cloudinary stores them. */
export interface CloudinaryAsset {
  publicId: string;
  resourceType: string;
  secureUrl: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
  /** The folder the asset sits in (`asset_folder` with dynamic folders, else from the public id). */
  folder: string;
}

function isNotFound(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const withCode = error as { http_code?: unknown; error?: { http_code?: unknown } };
  return withCode.http_code === 404 || withCode.error?.http_code === 404;
}

/** Looks the asset up with the Admin API; null if Cloudinary has no such image. */
export async function getAsset(publicId: string): Promise<CloudinaryAsset | null> {
  let resource: Record<string, unknown>;
  try {
    resource = (await cloudinary.api.resource(publicId, { resource_type: 'image' })) as Record<
      string,
      unknown
    >;
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }

  const id = String(resource.public_id ?? publicId);
  const assetFolder =
    typeof resource.asset_folder === 'string'
      ? resource.asset_folder
      : typeof resource.folder === 'string'
        ? resource.folder
        : id.includes('/')
          ? id.slice(0, id.lastIndexOf('/'))
          : '';

  return {
    publicId: id,
    resourceType: String(resource.resource_type ?? ''),
    secureUrl: String(resource.secure_url ?? ''),
    width: Number(resource.width ?? 0),
    height: Number(resource.height ?? 0),
    format: String(resource.format ?? '').toLowerCase(),
    bytes: Number(resource.bytes ?? 0),
    folder: assetFolder,
  };
}

/** Deletes the asset and purges cached copies. Throws if Cloudinary fails. */
export async function destroyAsset(publicId: string): Promise<void> {
  const result = (await cloudinary.uploader.destroy(publicId, {
    resource_type: 'image',
    invalidate: true,
  })) as { result?: string };
  // "not found" is fine: the asset is already gone.
  if (result.result !== 'ok' && result.result !== 'not found') {
    throw new Error(`Cloudinary destroy returned "${String(result.result)}"`);
  }
}
