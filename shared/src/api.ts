// Response envelope shared by every JSON endpoint (see docs/api.md#response-shape).
import type { SubscriberCounts } from './subscribers.js';

export interface ValidationIssue {
  path: (string | number)[];
  message: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
}

/** `M` lets a list add fields to its `meta`, e.g. the subscriber counts. */
export interface ApiSuccess<T, M extends PaginationMeta = PaginationMeta> {
  success: true;
  data: T;
  meta?: M;
}

export interface ApiError {
  code: string;
  message: string;
  details?: ValidationIssue[];
}

export interface ApiFailure {
  success: false;
  error: ApiError;
}

export type ApiResponse<T, M extends PaginationMeta = PaginationMeta> =
  ApiSuccess<T, M> | ApiFailure;

/** GET /api/v1/admin/subscribers: pagination plus counts over the whole list. */
export interface SubscribersMeta extends PaginationMeta {
  counts: SubscriberCounts;
}
