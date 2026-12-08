// Fills shown when a post has no image (docs/ui.md#blog). Listed in full so Tailwind sees every class.

/** BlogCard thumbnails. */
export const THUMBNAIL_FILLS = [
  'bg-lavender-300',
  'bg-accent-400',
  'bg-primary-400',
  'bg-lavender-200',
  'bg-accent-300',
  'bg-primary-200',
] as const;

/** StoryCard media and carousel art. */
export const GRADIENT_FILLS = [
  'bg-linear-to-br from-lavender-200 to-primary-400',
  'bg-linear-to-br from-accent-200 to-accent-600',
  'bg-linear-to-br from-primary-100 to-lavender-300',
] as const;

/** Picks a fill by index, wrapping around. */
export function pickFill<T>(fills: readonly T[], index: number): T {
  const i = ((Math.trunc(index) % fills.length) + fills.length) % fills.length;
  return fills[i] as T;
}
