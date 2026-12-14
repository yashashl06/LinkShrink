const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(
  /\/+$/,
  ''
);

async function requestJson(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new Error(
      `Unable to reach the LinkShrink backend at ${API_BASE_URL}. Please ensure the backend server is running.`
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data?.error || `Request failed with status ${response.status}.`);
  }

  return data;
}

export function checkHealth() {
  return requestJson('/api/health');
}

export async function fetchUrls() {
  const data = await requestJson('/api/urls');
  return Array.isArray(data?.urls) ? data.urls : [];
}

export async function shortenUrl(url) {
  const data = await requestJson('/api/shorten', {
    method: 'POST',
    body: JSON.stringify({ url }),
  });
  return data.url;
}
