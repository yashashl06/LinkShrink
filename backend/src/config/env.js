import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(backendRoot, '.env') });

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function normalizeBaseUrl(url, port) {
  const raw = (url || `http://localhost:${port}`).trim();
  return raw.replace(/\/+$/, '');
}

const DEFAULT_CORS_ORIGINS = 'http://localhost:5173,http://localhost:3000';

function normalizeOrigin(origin) {
  const trimmed = origin.trim();
  return trimmed === '*' ? '*' : trimmed.replace(/\/+$/, '');
}

export function loadConfig(overrides = {}) {
  const port = parsePositiveInt(overrides.port ?? process.env.PORT, 5000);
  const rawDataFile = overrides.dataFile ?? process.env.DATA_FILE ?? './data/urls.json';
  const dataFile = path.isAbsolute(rawDataFile)
    ? rawDataFile
    : path.resolve(backendRoot, rawDataFile);

  const rawCorsInput = overrides.corsOrigin ?? process.env.CORS_ORIGIN;
  const corsOriginRaw =
    typeof rawCorsInput === 'string' && rawCorsInput.trim().length > 0
      ? rawCorsInput
      : DEFAULT_CORS_ORIGINS;

  const corsOrigins = Array.from(
    new Set(
      corsOriginRaw
        .split(',')
        .map(normalizeOrigin)
        .filter(Boolean)
    )
  );

  return {
    port,
    baseUrl: normalizeBaseUrl(overrides.baseUrl ?? process.env.BASE_URL, port),
    corsOrigins,
    dataFile,
    shortCodeLength: parsePositiveInt(
      overrides.shortCodeLength ?? process.env.SHORT_CODE_LENGTH,
      7
    ),
  };
}
