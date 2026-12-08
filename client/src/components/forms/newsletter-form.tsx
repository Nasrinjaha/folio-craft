import { Check, Mail, Send } from 'lucide-react';
import { useId, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import { subscribeBodySchema } from '@my-portfolio/shared';
import type { SubscribeInput } from '@my-portfolio/shared';

import { Icon } from '@/components/core/icon';
import { Button as ButtonPrimitive } from '@/components/ui/button';
import { Input as InputPrimitive } from '@/components/ui/input';
import { focusRing, focusRingInverse } from '@/lib/focus';
import { cn } from '@/lib/utils';

type Status = 'idle' | 'loading' | 'success' | 'invalid' | 'error';

const GENERIC_ERROR = 'Something went wrong. Please try again.';

export interface NewsletterFormProps {
  /** Visible label. Without it, the input is labelled "Email address" for screen readers. */
  label?: string;
  placeholder?: string;
  buttonLabel?: string;
  /** For dark surfaces. */
  inverse?: boolean;
  /** The page the form is on; sent with the email. */
  source: SubscribeInput['source'];
  /** Sends the sign-up. Reject (ideally with a safe, readable message) to show the error state. */
  onSubmit: (input: SubscribeInput) => Promise<void>;
}

/**
 * Newsletter sign-up, UI only: the caller passes `onSubmit` (later, a POST /api/v1/subscribers call).
 * The loading and error styles are provisional until designed (docs/ui.md#newsletterform).
 */
export function NewsletterForm({
  label,
  placeholder = 'you@example.com',
  buttonLabel = 'Subscribe',
  inverse = false,
  source,
  onSubmit,
}: NewsletterFormProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState<string | null>(null);

  const loading = status === 'loading';
  const success = status === 'success';
  const hasMessage = (status === 'invalid' || status === 'error') && message !== null;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
    // Editing after a result starts over (success resets, as the design says).
    if (status !== 'idle' && status !== 'loading') {
      setStatus('idle');
      setMessage(null);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    const parsed = subscribeBodySchema.shape.email.safeParse(email);
    if (!parsed.success) {
      setStatus('invalid');
      setMessage(parsed.error.issues[0]?.message ?? 'Enter a valid email address');
      return;
    }

    setStatus('loading');
    setMessage(null);
    try {
      await onSubmit({ email: parsed.data, source });
      setStatus('success');
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error && error.message ? error.message : GENERIC_ERROR);
    }
  };

  return (
    <form
      noValidate
      aria-busy={loading}
      onSubmit={handleSubmit}
      className="flex w-full max-w-[440px] flex-col gap-2"
    >
      {label ? (
        <label
          htmlFor={id}
          className={cn('text-sm font-medium', inverse ? 'text-white/80' : 'text-muted-foreground')}
        >
          {label}
        </label>
      ) : null}

      <div className="flex h-14 items-center gap-2 rounded-lg border border-default bg-white py-1.5 pr-1.5 pl-4 shadow-sm transition duration-fast ease-out-soft focus-within:border-primary-400 focus-within:shadow-focus">
        <Icon icon={Mail} size={18} className="text-ink-400" />
        <InputPrimitive
          id={id}
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={handleChange}
          placeholder={placeholder}
          aria-label={label ? undefined : 'Email address'}
          aria-invalid={status === 'invalid' ? true : undefined}
          aria-describedby={hasMessage ? messageId : undefined}
          className="h-auto min-w-0 flex-1 rounded-none border-0 bg-transparent p-0 text-[15px] text-ink-900 shadow-none outline-none placeholder:text-ink-500 focus-visible:ring-0 aria-invalid:ring-0 md:text-[15px] dark:bg-transparent"
        />
        <ButtonPrimitive
          type="submit"
          disabled={loading}
          focusableWhenDisabled
          className={cn(
            'h-11 gap-2 rounded-[10px] border-0 px-4 text-sm font-semibold text-white transition duration-fast ease-out-soft',
            inverse ? focusRingInverse : focusRing,
            success ? 'bg-accent-600 hover:bg-accent-600' : 'bg-primary-400 hover:bg-primary-500',
          )}
        >
          {success ? (
            <>
              <Icon icon={Check} size={16} />
              Subscribed
            </>
          ) : (
            <>
              <Icon icon={Send} size={16} />
              {loading ? 'Subscribing…' : buttonLabel}
            </>
          )}
        </ButtonPrimitive>
      </div>

      {hasMessage ? (
        // Error red fails AA on dark surfaces (3.26:1), so inverse uses white/82.
        <p
          id={messageId}
          role="alert"
          className={cn('text-[13px]', inverse ? 'text-white/82' : 'text-error')}
        >
          {message}
        </p>
      ) : null}

      <p aria-live="polite" className="sr-only">
        {success ? 'Subscribed. Thanks for signing up.' : ''}
      </p>
    </form>
  );
}
