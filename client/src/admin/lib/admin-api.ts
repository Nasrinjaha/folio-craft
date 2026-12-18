// The admin API client (docs/auth.md#client-flow): calls /api/v1/admin…, sends the CSRF header on
// state-changing requests, and on a 401 refreshes once and retries. If that fails, the session is
// over: listeners are told so the UI can show the password page.
import { ApiError, apiRequest } from '@/lib/api';
import type { HttpMethod } from '@/lib/api';

const CSRF_COOKIE = 'admin_csrf';
const CSRF_HEADER = 'X-CSRF-Token';

/** Auth routes that must not trigger a refresh-and-retry of their own. */
const NO_RETRY = new Set(['/auth/login', '/auth/refresh']);

interface AdminRequestOptions {
  body?: unknown;
  signal?: AbortSignal;
}

function readCsrfToken(): string | undefined {
  for (const part of document.cookie.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === CSRF_COOKIE) return decodeURIComponent(rest.join('='));
  }
  return undefined;
}

function send<T>(method: HttpMethod, path: string, options: AdminRequestOptions): Promise<T> {
  const headers: Record<string, string> = {};
  if (method !== 'GET') {
    const token = readCsrfToken();
    if (token) headers[CSRF_HEADER] = token;
  }
  return apiRequest<T>(`/admin${path}`, { method, headers, credentials: 'include', ...options });
}

// One refresh at a time: requests that get a 401 together share it (the server rotates the token).
let refreshing: Promise<boolean> | null = null;

function refreshOnce(): Promise<boolean> {
  refreshing ??= send('POST', '/auth/refresh', {})
    .then(
      () => true,
      () => false,
    )
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

const expiredListeners = new Set<() => void>();

/** Called when the session can't be recovered. Returns an unsubscribe function. */
export function onSessionExpired(listener: () => void): () => void {
  expiredListeners.add(listener);
  return () => {
    expiredListeners.delete(listener);
  };
}

function notifySessionExpired(): void {
  for (const listener of expiredListeners) listener();
}

/** Sends a request to `/api/v1/admin<path>` and returns `data`; throws ApiError on any failure. */
export async function adminRequest<T>(
  method: HttpMethod,
  path: string,
  options: AdminRequestOptions = {},
): Promise<T> {
  try {
    return await send<T>(method, path, options);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || NO_RETRY.has(path)) throw error;
  }

  if (!(await refreshOnce())) {
    notifySessionExpired();
    throw new ApiError(401, 'UNAUTHORIZED', 'Please log in again');
  }

  try {
    return await send<T>(method, path, options);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) notifySessionExpired();
    throw error;
  }
}
