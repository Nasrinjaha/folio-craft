// Bodies for the admin auth routes (see docs/auth.md#passwords and docs/api.md#auth-routes).
import { z } from 'zod';

/** Argon2id has no 72-byte limit; 128 characters caps how long hashing can take. Not trimmed. */
const MAX = 128;

/** A new password: 12–128 characters. */
export const passwordSchema = z
  .string({ error: 'Password is required' })
  .min(12, 'Use at least 12 characters')
  .max(MAX, `Use at most ${MAX} characters`);

/** A password being checked: any non-empty value up to the cap, so the rules don't leak. */
const enteredPasswordSchema = z
  .string({ error: 'Password is required' })
  .min(1, 'Password is required')
  .max(MAX, `Use at most ${MAX} characters`);

export const loginBodySchema = z.object({
  password: enteredPasswordSchema,
});

export type LoginInput = z.infer<typeof loginBodySchema>;

export const changePasswordBodySchema = z
  .object({
    currentPassword: enteredPasswordSchema,
    newPassword: passwordSchema,
  })
  .refine((body) => body.newPassword !== body.currentPassword, {
    path: ['newPassword'],
    message: 'Choose a password different from the current one',
  });

export type ChangePasswordInput = z.infer<typeof changePasswordBodySchema>;
