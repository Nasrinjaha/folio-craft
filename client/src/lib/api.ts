// Typed fetch for the REST API (docs/api.md#response-shape). Failures become an ApiError carrying the
// server's `code` and safe `message` (docs/errors-and-validation.md#error-handling-on-the-client).
import type { ApiResponse, ValidationIssue } from '@my-portfolio/shared';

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

/** GETs `/api/v1<path>` and returns `data`; throws ApiError on any failure. */
export async function apiGet<T>(path: string, options: { signal?: AbortSignal } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      headers: { Accept: 'application/json' },
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server');
  }

  let body: ApiResponse<T> | null;
  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    body = null;
  }

  if (body?.success === true) return body.data;
  if (body && body.success === false) {
    const { code, message, details } = body.error;
    throw new ApiError(response.status, code, message, details);
  }
  throw new ApiError(response.status, 'INTERNAL_ERROR', 'Something went wrong');
}
