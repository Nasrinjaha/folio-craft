import type { Tone } from '@my-portfolio/shared';

import { focusRing } from '@/lib/focus';
import { cn } from '@/lib/utils';

import { TONE_LABEL, TONE_SWATCH } from '../../lib/profile-display';
import { errorClass, labelClass } from '../posts/field-styles';

const TONES: Tone[] = ['BLUE', 'SKY', 'STEEL'];

export interface TonePickerProps {
  value: string | undefined;
  onChange: (tone: Tone) => void;
  error?: string;
}

export function TonePicker({ value, onChange, error }: TonePickerProps) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className={cn(labelClass, 'mb-2')}>Tone</legend>
      <div role="radiogroup" aria-label="Tone" className="flex flex-wrap gap-2">
        {TONES.map((tone) => {
          const selected = value === tone;
          return (
            <button
              key={tone}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(tone)}
              className={cn(
                'inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold text-ink-700',
                selected
                  ? 'border-primary-400 bg-primary-50'
                  : 'border-subtle bg-white hover:bg-ink-50',
                focusRing,
              )}
            >
              <span aria-hidden="true" className={cn('size-4 rounded-full', TONE_SWATCH[tone])} />
              {TONE_LABEL[tone]}
            </button>
          );
        })}
      </div>
      {error ? <p className={errorClass}>{error}</p> : null}
    </fieldset>
  );
}
