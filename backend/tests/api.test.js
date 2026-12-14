import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import { JsonUrlStore } from '../src/storage/jsonStore.js';
import { validateHttpUrl } from '../src/utils/urlValidator.js';

describe('validateHttpUrl', () => {
  it('accepts valid http and https URLs', () => {
    assert.deepEqual(validateHttpUrl('https://example.com/path?x=1'), {
      valid: true,
      url: 'https://example.com/path?x=1',
    });
    assert.deepEqual(validateHttpUrl('  http://localhost:3000/test  '), {
      valid: true,
      url: 'http://localhost:3000/test',
    });
  });

  it('rejects empty, malformed, and non-HTTP/HTTPS URLs', () => {
    assert.equal(validateHttpUrl('').valid, false);
    assert.equal(validateHttpUrl('not-a-url').valid, false);
    assert.equal(validateHttpUrl('ftp://example.com/file').valid, false);
    assert.equal(validateHttpUrl('javascript:alert(1)').valid, false);
    assert.equal(validateHttpUrl('https://example .com').valid, false);
  });
});

describe('LinkShrink Backend API', () => {
  let tempDir;
  let server;
  let baseUrl;
  let dataFile;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'linkshrink-test-'));
    dataFile = path.join(tempDir, 'urls.json');

    const store = new JsonUrlStore(dataFile);
    await store.init();

    const config = {
      port: 0,
      baseUrl: 'http://localhost:5000',
      corsOrigins: ['http://localhost:5173', 'http://localhost:3000'],
      dataFile,
      shortCodeLength: 7,
    };

    const app = createApp({ store, config });
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (tempDir) {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });

  it('GET /api/health returns 200 ok', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'linkshrink-backend');
  });

  it('POST /api/shorten validates URL and persists record, GET /api/urls lists it, GET /:code redirects', async () => {
    const invalidRes = await fetch(`${baseUrl}/api/shorten`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'ftp://invalid.example.com' }),
    });
    assert.equal(invalidRes.status, 400);
    const invalidBody = await invalidRes.json();
    assert.match(invalidBody.error, /HTTP and HTTPS/i);

    const createRes = await fetch(`${baseUrl}/api/shorten`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://developer.mozilla.org/en-US/' }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.ok(created.url.code);
    assert.equal(created.url.originalUrl, 'https://developer.mozilla.org/en-US/');
    assert.ok(created.url.createdAt);

    const listRes = await fetch(`${baseUrl}/api/urls`);
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.urls.length, 1);
    assert.equal(listBody.urls[0].code, created.url.code);

    const savedJson = JSON.parse(await fs.readFile(dataFile, 'utf8'));
    assert.equal(savedJson.urls.length, 1);

    const redirectRes = await fetch(`${baseUrl}/${created.url.code}`, {
      redirect: 'manual',
    });
    assert.equal(redirectRes.status, 302);
    assert.equal(redirectRes.headers.get('location'), 'https://developer.mozilla.org/en-US/');
  });

  it('GET /:code returns 404 for unknown short code', async () => {
    const res = await fetch(`${baseUrl}/doesNotExist99`, {
      headers: { Accept: 'application/json' },
    });
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.code, 'doesNotExist99');
  });

  it('allows CORS requests and OPTIONS preflight from http://localhost:3000 and http://localhost:5173', async () => {
    for (const origin of ['http://localhost:3000', 'http://localhost:5173']) {
      const healthRes = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: origin },
      });
      assert.equal(healthRes.status, 200);
      assert.equal(healthRes.headers.get('access-control-allow-origin'), origin);

      const preflightRes = await fetch(`${baseUrl}/api/shorten`, {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'Content-Type',
        },
      });
      assert.equal(preflightRes.status, 204);
      assert.equal(preflightRes.headers.get('access-control-allow-origin'), origin);
      assert.match(preflightRes.headers.get('access-control-allow-methods') || '', /POST/);
      assert.match(
        preflightRes.headers.get('access-control-allow-headers') || '',
        /Content-Type/i
      );
    }
  });

  it('rejects disallowed CORS origins with 403', async () => {
    const res = await fetch(`${baseUrl}/api/urls`, {
      headers: { Origin: 'http://unauthorized.example.com' },
    });
    assert.equal(res.status, 403);
    assert.equal(res.headers.get('access-control-allow-origin'), null);
  });
});

describe('CORS configuration', () => {
  it('includes both localhost:5173 and localhost:3000 by default and respects overrides', () => {
    const prevCorsOrigin = process.env.CORS_ORIGIN;
    try {
      delete process.env.CORS_ORIGIN;
      const defaultConfig = loadConfig();
      assert.deepEqual(defaultConfig.corsOrigins, [
        'http://localhost:5173',
        'http://localhost:3000',
      ]);

      const customConfig = loadConfig({
        corsOrigin: 'http://localhost:3000/, https://app.example.com/',
      });
      assert.deepEqual(customConfig.corsOrigins, [
        'http://localhost:3000',
        'https://app.example.com',
      ]);
    } finally {
      if (prevCorsOrigin === undefined) {
        delete process.env.CORS_ORIGIN;
      } else {
        process.env.CORS_ORIGIN = prevCorsOrigin;
      }
    }
  });

  it('disallows wildcard origin when credentials are enabled', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'linkshrink-cors-'));
    const dataFile = path.join(tempDir, 'urls.json');
    const store = new JsonUrlStore(dataFile);
    await store.init();

    const app = createApp({
      store,
      config: {
        port: 0,
        baseUrl: 'http://localhost:5000',
        corsOrigins: ['*'],
        corsCredentials: true,
        dataFile,
        shortCodeLength: 7,
      },
    });

    const server = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });

    try {
      const port = server.address().port;
      const res = await fetch(`http://127.0.0.1:${port}/api/health`, {
        headers: { Origin: 'http://localhost:3000' },
      });
      assert.equal(res.status, 403);
      assert.equal(res.headers.get('access-control-allow-origin'), null);
    } finally {
      await new Promise((resolve) => server.close(resolve));
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });
});
