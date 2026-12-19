import { ICON_NAMES } from '@my-portfolio/shared';

import { Icon } from '@/components/core/icon';
import { focusRing } from '@/lib/focus';
import { iconFor } from '@/lib/icon-registry';
import { cn } from '@/lib/utils';

import { errorClass, labelClass } from '../posts/field-styles';

export interface IconPickerProps {
  label: string;
  value: string | undefined;
  onChange: (name: string) => void;
  error?: string;
}

/** A grid of the allowed stored icons (docs/ui.md#stored-icon-names); only ICON_NAMES are offered. */
export function IconPicker({ label, value, onChange, error }: IconPickerProps) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className={cn(labelClass, 'mb-2')}>{label}</legend>
      <div
        role="radiogroup"
        aria-label={label}
        aria-invalid={error ? true : undefined}
        className="grid grid-cols-[repeat(auto-fill,minmax(40px,1fr))] gap-1.5"
      >
        {ICON_NAMES.map((name) => {
          const selected = value === name;
          return (
            <button
              key={name}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={name.replace(/-/g, ' ')}
              title={name}
              onClick={() => onChange(name)}
              className={cn(
                'grid size-10 place-items-center rounded-md border text-ink-700 transition duration-fast',
                selected
                  ? 'border-primary-400 bg-primary-50 text-primary-700'
                  : 'border-subtle bg-white hover:bg-ink-50',
                focusRing,
              )}
            >
              <Icon icon={iconFor(name)} size={18} />
            </button>
          );
        })}
      </div>
      {error ? <p className={errorClass}>{error}</p> : null}
    </fieldset>
  );
}
