// The single error handler, registered after all routes
// (see docs/errors-and-validation.md#the-error-handler).
import type { NextFunction, Request, Response } from 'express';

import type { ApiError, ApiFailure } from '@my-portfolio/shared';

import { Prisma } from '../generated/prisma/client.js';
import { AppError, ValidationError } from '../lib/app-error.js';

interface ErrorResult {
  status: number;
  error: ApiError;
}

/** Body-parser's error for a malformed JSON body. */
function isJsonParseError(err: unknown): boolean {
  return (
    err instanceof SyntaxError &&
    'type' in err &&
    (err as SyntaxError & { type: unknown }).type === 'entity.parse.failed'
  );
}

function toErrorResult(err: unknown): ErrorResult {
  if (err instanceof ValidationError) {
    return {
      status: err.status,
      error: { code: err.code, message: err.message, details: err.details },
    };
  }

  if (err instanceof AppError) {
    return { status: err.status, error: { code: err.code, message: err.message } };
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return { status: 409, error: { code: 'CONFLICT', message: 'That value is already in use' } };
    }
    if (err.code === 'P2025') {
      return { status: 404, error: { code: 'RECORD_NOT_FOUND', message: 'Record not found' } };
    }
  }

  if (isJsonParseError(err)) {
    return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'Malformed JSON body' } };
  }

  return { status: 500, error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } };
}

// Express recognises an error handler by its four parameters, so `_next` must stay.
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response<ApiFailure>,
  _next: NextFunction,
): void {
  const { status, error } = toErrorResult(err);
  const context = { method: req.method, path: req.originalUrl, code: error.code };

  // Logger is TBD: expected errors without the stack, unexpected ones in full.
  if (status >= 500) {
    console.error('Unexpected error', context, err);
  } else {
    console.warn('Request failed', { ...context, status });
  }

  res.status(status).json({ success: false, error });
}
