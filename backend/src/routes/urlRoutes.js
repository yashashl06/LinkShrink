import express from 'express';
import { validateHttpUrl } from '../utils/urlValidator.js';
import { generateShortCode } from '../utils/codeGenerator.js';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderNotFoundHtml(code, frontendUrl) {
  const safeCode = escapeHtml(code);
  const safeHomeUrl = escapeHtml(frontendUrl || '/');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Link Not Found – LinkShrink</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      font-family: Inter, system-ui, -apple-system, sans-serif;
      background: radial-gradient(circle at 20% 20%, rgba(139, 92, 246, 0.2), transparent 45%),
                  radial-gradient(circle at 80% 80%, rgba(59, 130, 246, 0.2), transparent 45%),
                  #070811;
      color: #f1f5f9;
      padding: 1.5rem;
    }
    .card {
      max-width: 460px;
      width: 100%;
      background: rgba(15, 23, 42, 0.8);
      border: 1px solid rgba(139, 92, 246, 0.3);
      border-radius: 18px;
      padding: 2rem;
      text-align: center;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
    }
    .badge {
      display: inline-block;
      padding: 0.35rem 0.75rem;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 600;
      color: #c4b5fd;
      background: rgba(139, 92, 246, 0.16);
      border: 1px solid rgba(139, 92, 246, 0.35);
      margin-bottom: 1rem;
    }
    h1 {
      margin: 0 0 0.75rem;
      font-size: 1.5rem;
    }
    p {
      margin: 0 0 1.5rem;
      color: #94a3b8;
      line-height: 1.6;
    }
    code {
      color: #93c5fd;
      background: rgba(59, 130, 246, 0.14);
      padding: 0.15rem 0.45rem;
      border-radius: 6px;
    }
    a {
      display: inline-block;
      text-decoration: none;
      color: #ffffff;
      font-weight: 600;
      padding: 0.75rem 1.35rem;
      border-radius: 12px;
      background: linear-gradient(135deg, #8b5cf6, #3b82f6);
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="badge">404 • Unknown Short Code</div>
    <h1>Short URL not found</h1>
    <p>No destination URL is registered for code <code>${safeCode}</code>.</p>
    <a href="${safeHomeUrl}">Go to LinkShrink</a>
  </main>
</body>
</html>`;
}

export function createUrlRouter({ store, config }) {
  const apiRouter = express.Router();
  const redirectRouter = express.Router();

  const buildShortUrl = (code) => `${config.baseUrl}/${code}`;

  apiRouter.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'linkshrink-backend',
      timestamp: new Date().toISOString(),
    });
  });

  apiRouter.get('/urls', async (_req, res, next) => {
    try {
      const urls = await store.getAll();
      const formatted = urls.map((entry) => ({
        ...entry,
        shortUrl: buildShortUrl(entry.code),
      }));
      res.status(200).json({ urls: formatted });
    } catch (error) {
      next(error);
    }
  });

  apiRouter.post('/shorten', async (req, res, next) => {
    try {
      const validation = validateHttpUrl(req.body?.url);
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      const record = await store.createEntry({
        originalUrl: validation.url,
        generateCode: () => generateShortCode(config.shortCodeLength),
        buildShortUrl,
      });

      return res.status(201).json({ url: record });
    } catch (error) {
      return next(error);
    }
  });

  apiRouter.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  redirectRouter.get('/:code', async (req, res, next) => {
    try {
      const { code } = req.params;
      if (!/^[A-Za-z0-9_-]+$/.test(code)) {
        return res.status(404).format({
          json: () => res.json({ error: 'Short URL not found.', code }),
          html: () => res.send(renderNotFoundHtml(code, config.corsOrigins[0])),
          default: () => res.json({ error: 'Short URL not found.', code }),
        });
      }

      const entry = await store.findByCode(code);
      if (!entry) {
        return res.status(404).format({
          json: () => res.json({ error: 'Short URL not found.', code }),
          html: () => res.send(renderNotFoundHtml(code, config.corsOrigins[0])),
          default: () => res.json({ error: 'Short URL not found.', code }),
        });
      }

      return res.redirect(302, entry.originalUrl);
    } catch (error) {
      return next(error);
    }
  });

  return { apiRouter, redirectRouter };
}
