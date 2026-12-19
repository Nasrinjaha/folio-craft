// The admin API client (docs/auth.md#client-flow): calls /api/v1/admin…, sends the CSRF header on
// state-changing requests, and on a 401 refreshes once and retries. If that fails, the session is
// over: listeners are told so the UI can show the password page.
import type { PaginationMeta } from '@my-portfolio/shared';

import { ApiError, apiRequestPage } from '@/lib/api';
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

interface Page<T, M extends PaginationMeta = PaginationMeta> {
  data: T;
  meta: M | undefined;
}

function csrfHeaders(method: HttpMethod): Record<string, string> {
  const headers: Record<string, string> = {};
  if (method !== 'GET') {
    const token = readCsrfToken();
    if (token) headers[CSRF_HEADER] = token;
  }
  return headers;
}

function send<T, M extends PaginationMeta = PaginationMeta>(
  method: HttpMethod,
  path: string,
  options: AdminRequestOptions,
): Promise<Page<T, M>> {
  return apiRequestPage<T, M>(`/admin${path}`, {
    method,
    headers: csrfHeaders(method),
    credentials: 'include',
    ...options,
  });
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

/** Runs `attempt`; on a 401, refreshes once (shared) and runs it again. */
async function withRefresh<R>(path: string, attempt: () => Promise<R>): Promise<R> {
  try {
    return await attempt();
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || NO_RETRY.has(path)) throw error;
  }

  if (!(await refreshOnce())) {
    notifySessionExpired();
    throw new ApiError(401, 'UNAUTHORIZED', 'Please log in again');
  }

  try {
    return await attempt();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) notifySessionExpired();
    throw error;
  }
}

/** Sends a request to `/api/v1/admin<path>` and returns `data`; throws ApiError on any failure. */
export async function adminRequest<T>(
  method: HttpMethod,
  path: string,
  options: AdminRequestOptions = {},
): Promise<T> {
  return (await withRefresh(path, () => send<T>(method, path, options))).data;
}

/** GETs a paginated admin list: `data` plus the pagination `meta` (with any extra fields `M`). */
export function adminRequestPage<T, M extends PaginationMeta = PaginationMeta>(
  path: string,
  options: Omit<AdminRequestOptions, 'body'> = {},
): Promise<Page<T, M>> {
  return withRefresh(path, () => send<T, M>('GET', path, options));
}

export interface Download {
  blob: Blob;
  /** From Content-Disposition, or `fallbackName` if the header has none. */
  filename: string;
}

function filenameFrom(header: string | null): string | undefined {
  if (!header) return undefined;
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header)?.[1];
  if (encoded) return decodeURIComponent(encoded);
  return /filename="?([^";]+)"?/i.exec(header)?.[1];
}

async function fetchDownload(path: string, fallbackName: string): Promise<Download> {
  let response: Response;
  try {
    response = await fetch(`/api/v1/admin${path}`, { credentials: 'include' });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server');
  }
  if (!response.ok) {
    // Errors are still the JSON envelope (docs/api.md#response-shape).
    const body = (await response.json().catch(() => null)) as {
      error?: { code: string; message: string };
    } | null;
    throw new ApiError(
      response.status,
      body?.error?.code ?? 'INTERNAL_ERROR',
      body?.error?.message ?? 'Something went wrong',
    );
  }
  return {
    blob: await response.blob(),
    filename: filenameFrom(response.headers.get('Content-Disposition')) ?? fallbackName,
  };
}

/** GETs a file (the subscriber CSV), refreshing the session once on a 401 like other requests. */
export function adminDownload(path: string, fallbackName: string): Promise<Download> {
  return withRefresh(path, () => fetchDownload(path, fallbackName));
}
