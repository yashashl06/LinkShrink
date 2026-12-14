const MAX_URL_LENGTH = 2048;
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

/**
 * Validates that the input is a syntactically valid HTTP or HTTPS URL.
 * @param {unknown} rawUrl
 * @returns {{ valid: true, url: string } | { valid: false, error: string }}
 */
export function validateHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string') {
    return { valid: false, error: 'URL is required and must be a string.' };
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a URL to shorten.' };
  }

  if (trimmed.length > MAX_URL_LENGTH) {
    return {
      valid: false,
      error: `URL must not exceed ${MAX_URL_LENGTH} characters.`,
    };
  }

  if (/\s/.test(trimmed)) {
    return { valid: false, error: 'URL must not contain whitespace.' };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: 'Invalid URL format. Include http:// or https:// (e.g. https://example.com).',
    };
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    return {
      valid: false,
      error: 'Only HTTP and HTTPS URLs are supported.',
    };
  }

  if (!parsed.hostname) {
    return {
      valid: false,
      error: 'URL must include a valid domain or host.',
    };
  }

  return { valid: true, url: parsed.toString() };
}
