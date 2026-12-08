// Validates a request's params, query and body with Zod before the controller runs
// (see docs/errors-and-validation.md#at-the-route-boundary).
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodType } from 'zod';

import type { ValidationIssue } from '@my-portfolio/shared';

import { ValidationError } from '../lib/app-error.js';

interface RequestSchemas {
  params?: ZodType;
  query?: ZodType;
  body?: ZodType;
}

type RequestPart = keyof RequestSchemas;

const PARTS: RequestPart[] = ['params', 'query', 'body'];

export function validate(schemas: RequestSchemas): RequestHandler {
  return function validateRequest(req: Request, _res: Response, next: NextFunction): void {
    const issues: ValidationIssue[] = [];
    const parsed: Partial<Record<RequestPart, unknown>> = {};

    for (const part of PARTS) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (result.success) {
        parsed[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          issues.push({
            path: issue.path.filter((key) => typeof key !== 'symbol'),
            message: issue.message,
          });
        }
      }
    }

    if (issues.length > 0) {
      next(new ValidationError(issues));
      return;
    }

    // Replace each part with its parsed value (coerced, defaulted, unknown keys stripped).
    // Express 5 makes req.query a getter, so params and query are redefined on the request.
    for (const part of PARTS) {
      if (!(part in parsed)) continue;
      if (part === 'body') {
        req.body = parsed.body;
      } else {
        Object.defineProperty(req, part, {
          value: parsed[part],
          writable: true,
          enumerable: true,
          configurable: true,
        });
      }
    }

    next();
  };
}
