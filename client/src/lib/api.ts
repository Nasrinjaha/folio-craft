// Typed fetch for the REST API (docs/api.md#response-shape). Failures become an ApiError carrying the
// server's `code` and safe `message` (docs/errors-and-validation.md#error-handling-on-the-client).
import type {
  ApiResponse,
  ApiSuccess,
  PaginationMeta,
  ValidationIssue,
} from '@my-portfolio/shared';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ValidationIssue[] | undefined;

  constructor(status: number, code: string, message: string, details?: ValidationIssue[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  signal?: AbortSignal;
  method?: HttpMethod;
  body?: unknown;
  /** Extra headers, e.g. the admin CSRF header. */
  headers?: Record<string, string>;
  /** The admin client sends `include` (docs/auth.md#cookies); the fetch default otherwise. */
  credentials?: RequestCredentials;
}

/** Sends one request to `/api/v1<path>` and returns the success envelope; throws ApiError otherwise. */
async function request<T, M extends PaginationMeta = PaginationMeta>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiSuccess<T, M>> {
  const { signal, method = 'GET', body: payload } = options;
  const headers: Record<string, string> = { ...options.headers, Accept: 'application/json' };
  if (payload !== undefined) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers,
      body: payload === undefined ? undefined : JSON.stringify(payload),
      signal,
      credentials: options.credentials,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server');
  }

  let body: ApiResponse<T, M> | null;
  try {
    body = (await response.json()) as ApiResponse<T, M>;
  } catch {
    body = null;
  }

  if (body?.success === true) return body;
  if (body && body.success === false) {
    const { code, message, details } = body.error;
    throw new ApiError(response.status, code, message, details);
  }
  throw new ApiError(response.status, 'INTERNAL_ERROR', 'Something went wrong');
}

/** GETs `/api/v1<path>` and returns `data`; throws ApiError on any failure. */
export async function apiGet<T>(path: string, options: { signal?: AbortSignal } = {}): Promise<T> {
  return (await request<T>(path, options)).data;
}

/** GETs a paginated list: `data` plus `meta` (undefined if the server left it out). */
export async function apiGetPage<T>(
  path: string,
  options: { signal?: AbortSignal } = {},
): Promise<{ data: T; meta: PaginationMeta | undefined }> {
  const { data, meta } = await request<T>(path, options);
  return { data, meta };
}

/** POSTs a JSON body to `/api/v1<path>` and returns `data`; throws ApiError on any failure. */
export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  return (await request<T>(path, { method: 'POST', body })).data;
}

/** Sends any request to `/api/v1<path>` and returns `data`; throws ApiError on any failure. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return (await request<T>(path, options)).data;
}

/** Like apiRequest, but keeps the pagination `meta` (undefined if the server left it out). */
export async function apiRequestPage<T, M extends PaginationMeta = PaginationMeta>(
  path: string,
  options: RequestOptions = {},
): Promise<{ data: T; meta: M | undefined }> {
  const { data, meta } = await request<T, M>(path, options);
  return { data, meta };
}
