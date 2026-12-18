// Cloudinary delivery URLs at a given width (docs/ui.md#images). Only res.cloudinary.com upload URLs
// are transformed; any other URL is returned unchanged.

const UPLOAD_SEGMENT = '/image/upload/';

function isCloudinaryUpload(url: URL): boolean {
  return (
    url.protocol === 'https:' &&
    url.hostname === 'res.cloudinary.com' &&
    url.pathname.includes(UPLOAD_SEGMENT)
  );
}

/** The image at most `width` px wide, in the best format and quality the browser accepts. */
export function cloudinaryUrl(src: string, width: number): string {
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return src;
  }
  if (!isCloudinaryUpload(url)) return src;
  const transform = `f_auto,q_auto,c_limit,w_${Math.round(width)}`;
  url.pathname = url.pathname.replace(UPLOAD_SEGMENT, `${UPLOAD_SEGMENT}${transform}/`);
  return url.toString();
}

/** A `srcSet` at the given widths, or undefined when the URL can't be resized. */
export function cloudinarySrcSet(src: string, widths: readonly number[]): string | undefined {
  if (cloudinaryUrl(src, widths[0] ?? 0) === src) return undefined;
  return widths.map((width) => `${cloudinaryUrl(src, width)} ${width}w`).join(', ');
}
