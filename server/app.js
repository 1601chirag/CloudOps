import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { createApiRouter } from './routes/index.js';

export function createApp({ authAttemptLimit = 20 } = {}) {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_ORIGIN }));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', createApiRouter({ authAttemptLimit }));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
