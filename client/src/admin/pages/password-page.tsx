import { LockKeyhole } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import { loginBodySchema } from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import { Input } from '@/components/forms/input';
import { ApiError } from '@/lib/api';

import { useLogin } from '../hooks/use-admin-session';

const LOCK_MS = 15 * 60 * 1000;
const INVALID_MESSAGE = 'Invalid password';
const LOCKED_MESSAGE =
  'Too many failed attempts. The account is locked for 15 minutes; try again later.';
const RATE_LIMITED_MESSAGE = 'Too many attempts, try again shortly.';
const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

/** The message shown under the field (docs/admin.md#password-page). */
function loginErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return GENERIC_MESSAGE;
  switch (error.status) {
    case 401:
      return INVALID_MESSAGE;
    case 423:
      return LOCKED_MESSAGE;
    case 429:
      return RATE_LIMITED_MESSAGE;
    case 400:
      return error.details?.[0]?.message ?? error.message;
    default:
      return GENERIC_MESSAGE;
  }
}

/** Shown at the admin path when logged out: one centred card with the password field. */
export function PasswordPage() {
  const login = useLogin();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  // The server doesn't say when the lock ends: keep the form disabled for the lock period.
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);

  useEffect(() => {
    if (lockedUntil === null) return;
    const timer = window.setTimeout(() => {
      setLockedUntil(null);
      setError(undefined);
    }, lockedUntil - Date.now());
    return () => window.clearTimeout(timer);
  }, [lockedUntil]);

  const locked = lockedUntil !== null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = loginBodySchema.safeParse({ password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Password is required');
      return;
    }
    setError(undefined);
    login.mutate(parsed.data, {
      onError: (loginError) => {
        setPassword('');
        if (loginError instanceof ApiError && loginError.status === 423) {
          setLockedUntil(Date.now() + LOCK_MS);
        }
        setError(loginErrorMessage(loginError));
      },
    });
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-ink-50 px-6 py-12">
      <title>Log in · Admin</title>
      <form
        noValidate
        onSubmit={handleSubmit}
        aria-labelledby="admin-login-title"
        className="flex w-full max-w-[400px] flex-col gap-6 rounded-xl border border-subtle bg-white p-8 shadow-sm"
      >
        <div className="flex flex-col gap-2">
          <h1 id="admin-login-title" className="text-[26px] font-bold tracking-snug text-ink-900">
            Admin login
          </h1>
          <p className="text-sm text-ink-500">Enter your password to manage the site.</p>
        </div>
        <Input
          label="Password"
          type="password"
          name="password"
          icon={LockKeyhole}
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={locked}
          error={error}
        />
        <Button type="submit" fullWidth disabled={login.isPending || locked}>
          {login.isPending ? 'Logging in…' : 'Log in'}
        </Button>
      </form>
    </main>
  );
}
