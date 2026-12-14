import express from 'express';
import cors from 'cors';
import { createUrlRouter } from './routes/urlRoutes.js';

export function createApp({ store, config }) {
  const app = express();

  const normalizedOrigins = (config.corsOrigins || []).map((origin) => {
    const trimmed = String(origin).trim();
    return trimmed === '*' ? '*' : trimmed.replace(/\/+$/, '');
  });
  const credentials = Boolean(config.corsCredentials);
  const allowAllOrigins = !credentials && normalizedOrigins.includes('*');
  const allowedOriginSet = new Set(normalizedOrigins.filter((origin) => origin !== '*'));

  const corsOptions = {
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }

      const normalizedRequestOrigin = origin.replace(/\/+$/, '');
      if (allowAllOrigins || allowedOriginSet.has(normalizedRequestOrigin)) {
        callback(null, true);
        return;
      }

      callback(new Error('Origin is not allowed by CORS.'));
    },
    credentials,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204,
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));

  app.use(express.json({ limit: '16kb' }));

  app.use((error, _req, res, next) => {
    if (error instanceof SyntaxError && 'body' in error) {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    if (error?.message === 'Origin is not allowed by CORS.') {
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
