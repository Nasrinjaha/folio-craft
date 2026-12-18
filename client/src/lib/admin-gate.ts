// Recognises the secret admin path without knowing it: the bundle holds only its SHA-256
// (__ADMIN_PATH_HASH__, from vite.config.ts), so the path can't be read from the public JS
// (docs/admin.md#where-it-lives).

const SEGMENT_PATTERN = /^[A-Za-z0-9_-]{12,}$/;

/** Cheap synchronous filter: only a segment shaped like an admin path is worth hashing. */
export function couldBeAdminSegment(segment: string): boolean {
  return __ADMIN_PATH_HASH__ !== '' && SEGMENT_PATTERN.test(segment);
}

/** Resolves to the admin base path ("/<segment>") if `segment` is the secret one, else null. */
export async function matchAdminSegment(segment: string): Promise<string | null> {
  if (!couldBeAdminSegment(segment) || !globalThis.crypto?.subtle) return null;
  const base = `/${segment}`;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(base));
  const hex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  );
  return hex === __ADMIN_PATH_HASH__ ? base : null;
}
