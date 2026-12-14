import express from 'express';
import cors from 'cors';
import { createUrlRouter } from './routes/urlRoutes.js';

export function createApp({ store, config }) {
  const app = express();

  const allowAllOrigins = config.corsOrigins.includes('*');
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowAllOrigins || config.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin ${origin} is not allowed by CORS`));
      },
    })
  );

  app.use(express.json({ limit: '16kb' }));

  app.use((error, _req, res, next) => {
    if (error instanceof SyntaxError && 'body' in error) {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    if (error?.message?.includes('CORS')) {
      return res.status(403).json({ error: error.message });
    }
    return next(error);
  });

  const { apiRouter, redirectRouter } = createUrlRouter({ store, config });
  app.use('/api', apiRouter);
  app.use('/', redirectRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Resource not found.' });
  });

  app.use((error, _req, res, _next) => {
    console.error('[LinkShrink Backend Error]', error);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
