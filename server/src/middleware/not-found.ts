// Catch-all for unknown routes, registered just before the error handler.
import type { Request, Response } from 'express';

import type { ApiFailure } from '@my-portfolio/shared';

export function notFound(_req: Request, res: Response<ApiFailure>): void {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Route not found' },
  });
}
