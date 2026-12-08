import type { LucideIcon } from 'lucide-react';
import { useId } from 'react';
import type { ComponentProps } from 'react';

import { Icon } from '@/components/core/icon';
import { Input as InputPrimitive } from '@/components/ui/input';
import { Textarea as TextareaPrimitive } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

interface FieldProps {
  label: string;
  /** Decorative leading icon. */
  icon?: LucideIcon;
  /** Shown in place of the hint and marks the field invalid. */
  error?: string;
  hint?: string;
}

type SingleLineProps = FieldProps & {
  multiline?: false;
} & Omit<ComponentProps<'input'>, 'className' | 'style' | 'size'>;

type MultiLineProps = FieldProps & {
  multiline: true;
  rows?: number;
} & Omit<ComponentProps<'textarea'>, 'className' | 'style'>;

export type InputProps = SingleLineProps | MultiLineProps;

// Reset the primitive's own box, ring and font size: the field box below draws them.
const controlReset =
  'h-auto min-h-0 flex-1 rounded-none border-0 bg-transparent p-0 text-[15px] leading-normal text-ink-900 shadow-none outline-none md:text-[15px] placeholder:text-ink-500 focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent';

export function Input(props: InputProps) {
  const id = useId();
  const { label, icon, error, hint } = props;
  const messageId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  const fieldBox = cn(
    'flex min-h-12 gap-2 rounded-md border bg-white px-4 transition duration-fast ease-out-soft',
    'focus-within:border-primary-400 focus-within:shadow-focus',
    error ? 'border-error' : 'border-default',
    props.multiline ? 'items-start py-3' : 'items-center',
  );

  let control;
  if (props.multiline) {
    const { label: _l, icon: _i, error: _e, hint: _h, multiline: _m, rows = 4, ...rest } = props;
    control = (
      <TextareaPrimitive
        {...rest}
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={messageId}
        className={cn(controlReset, 'field-sizing-fixed resize-y')}
      />
    );
  } else {
    const { label: _l, icon: _i, error: _e, hint: _h, multiline: _m, ...rest } = props;
    control = (
      <InputPrimitive
        {...rest}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={messageId}
        className={controlReset}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-ink-700">
        {label}
      </label>
      <div className={fieldBox}>
        {icon ? (
          <Icon
            icon={icon}
            size={18}
            className={cn('text-ink-400', props.multiline ? 'mt-0.5' : null)}
          />
        ) : null}
        {control}
      </div>
      {error ? (
        <p id={messageId} className="text-[13px] text-error">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-[13px] text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
