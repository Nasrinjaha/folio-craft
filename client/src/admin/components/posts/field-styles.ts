// Shared look for the editor's native controls, matching components/forms/input.tsx.
export const labelClass = 'text-sm font-semibold text-ink-700';
export const errorClass = 'text-[13px] text-error';
export const hintClass = 'text-[13px] text-muted-foreground';
export const controlClass =
  'min-h-12 w-full rounded-md border bg-white px-4 text-[15px] text-ink-900 outline-none transition duration-fast ease-out-soft focus-visible:border-primary-400 focus-visible:shadow-focus disabled:cursor-not-allowed disabled:opacity-60';

export function borderFor(error: string | undefined): string {
  return error ? 'border-error' : 'border-default';
}
