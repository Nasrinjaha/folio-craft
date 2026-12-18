// Argon2id password hashing (docs/auth.md#passwords). The plain password is never stored or logged.
import * as argon2 from 'argon2';

/** At least the OWASP minimum: 19 MiB memory, 2 iterations, parallelism 1. */
const OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;

/** The standard encoded string ($argon2id$v=19$m=…,t=…,p=…$salt$hash). */
export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, OPTIONS);
}

/**
 * Constant-time check. A malformed stored hash (e.g. the seed's "!seed-no-login") is a mismatch,
 * never an error the caller has to handle.
 */
export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  if (!hash.startsWith('$argon2')) return false;
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

/** True when the hash was made with older (weaker) parameters and should be redone. */
export function needsRehash(hash: string): boolean {
  if (!hash.startsWith('$argon2')) return true;
  try {
    return argon2.needsRehash(hash, OPTIONS);
  } catch {
    return true;
  }
}

/**
 * A real hash of a random value, verified against when there is no owner row, so a missing account
 * takes as long to reject as a wrong password.
 */
let dummyHash: Promise<string> | null = null;
export async function verifyDummy(password: string): Promise<false> {
  dummyHash ??= hashPassword(crypto.randomUUID());
  await argon2.verify(await dummyHash, password).catch(() => false);
  return false;
}
