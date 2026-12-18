// Direct, signed uploads from the browser to Cloudinary (docs/database.md#image-uploads-cloudinary).
// XHR rather than fetch, because fetch can't report upload progress. No cookies are sent.
import { MEDIA_MAX_BYTES } from '@my-portfolio/shared';
import type { MediaSignature } from '@my-portfolio/shared';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

/** For the file input's `accept`. */
export const ACCEPTED_IMAGE_TYPES = [...ALLOWED_TYPES].join(',');

export const FILE_RULES = 'JPG, PNG, WebP or AVIF, up to 5 MB';

/** Why the file can't be uploaded, or null if it can. Checked before any upload starts. */
export function checkFile(file: File): string | null {
  if (!ALLOWED_TYPES.has(file.type)) return `"${file.name}" isn't a JPG, PNG, WebP or AVIF image.`;
  if (file.size > MEDIA_MAX_BYTES) return `"${file.name}" is larger than 5 MB.`;
  if (file.size === 0) return `"${file.name}" is empty.`;
  return null;
}

interface CloudinaryUploadResponse {
  public_id?: string;
  error?: { message?: string };
}

/** Uploads the file with a server-made signature and resolves to Cloudinary's `public_id`. */
export function uploadToCloudinary(
  file: File,
  signature: MediaSignature,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Upload cancelled', 'AbortError'));
      return;
    }

    const xhr = new XMLHttpRequest();
    xhr.open(
      'POST',
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/image/upload`,
    );

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => {
      let body: CloudinaryUploadResponse | null;
      try {
        body = JSON.parse(xhr.responseText) as CloudinaryUploadResponse;
      } catch {
        body = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && body?.public_id) {
        onProgress(1);
        resolve(body.public_id);
      } else {
        const reason = body?.error?.message;
        reject(new Error(reason ? `Upload failed: ${reason}` : 'Upload failed. Please try again.'));
      }
    };
    xhr.onerror = () =>
      reject(new Error('Could not reach Cloudinary. Check your connection and try again.'));
    xhr.onabort = () => reject(new DOMException('Upload cancelled', 'AbortError'));
    signal?.addEventListener('abort', () => xhr.abort(), { once: true });

    // Exactly the parameters the server signed, plus the file and key.
    const form = new FormData();
    form.append('file', file);
    form.append('api_key', signature.apiKey);
    form.append('timestamp', String(signature.timestamp));
    form.append('signature', signature.signature);
    form.append('folder', signature.folder);
    form.append('allowed_formats', signature.allowedFormats);
    xhr.send(form);
  });
}
