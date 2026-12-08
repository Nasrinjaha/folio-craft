// The focus ring every focusable element uses (docs/ui.md#focus): a 2px outline with a 2px offset
// plus the periwinkle halo. `outline-solid` is needed because primitives set `outline-none`.
// `ring-0` turns off the shadcn primitives' own focus ring.
export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary-400 focus-visible:shadow-focus focus-visible:ring-0';

/** The same ring on dark surfaces: the outline is lavender-300. */
export const focusRingInverse =
  'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-lavender-300 focus-visible:shadow-focus focus-visible:ring-0';
