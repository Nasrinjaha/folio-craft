// An expected failure with a status, a code and a message that is safe to send to the client
// (see docs/errors-and-validation.md#expected-errors-apperror).
import type { ValidationIssue } from '@my-portfolio/shared';

export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  /** Optional per-field messages, e.g. a 409 that belongs under one form field. */
  readonly details: ValidationIssue[] | undefined;

  constructor(status: number, code: string, message: string, details?: ValidationIssue[]) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** A request that failed Zod validation: 400 with one detail per failing field. */
export class ValidationError extends AppError {
  declare readonly details: ValidationIssue[];

  constructor(details: ValidationIssue[]) {
    super(400, 'VALIDATION_ERROR', 'Invalid request', details);
    this.name = 'ValidationError';
  }
}
