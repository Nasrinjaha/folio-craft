// Builds the Express app without listening, so tests can use it directly.
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import type { Express } from 'express';
import helmet from 'helmet';

import { env } from './config/env.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFound } from './middleware/not-found.js';
import { apiRouter } from './routes/index.js';

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  // Only the known client origin, with cookies (see docs/security.md#cors).
  app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
  app.use(express.json());
  // Unsigned cookies only: auth cookies carry their own integrity (JWT signature, hashed tokens).
  app.use(cookieParser());

  app.use('/api/v1', apiRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
