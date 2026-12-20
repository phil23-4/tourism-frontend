// Central API client.
//
// `NEXT_PUBLIC_API_URL` must be the API ORIGIN, e.g. https://api-tourism.onrender.com.
// Every request path below already carries the /v1 prefix, so a value such as
// `https://api-tourism.onrender.com/v1` (or `.../api/v1`) turns each call into
// `/v1/v1/...` — the API answers those with 404 {"message":"Not found"} and the
// site renders empty. That exact misconfiguration shipped a build where every
// fetch failed, so the origin is normalised here and the mistake is reported
// once, server-side, instead of failing silently.

const DEFAULT_API_ORIGIN = 'https://api-tourism.onrender.com';

export function normalizeApiOrigin(value) {
  const raw = (value || '').trim();
  if (!raw) return DEFAULT_API_ORIGIN;

  let origin = raw.replace(/\/+$/, '');
  let stripped = '';
  let previous = null;

  // Peel off duplicated prefixes until the origin is stable, e.g.
  // .../api/v1 -> .../v1 -> ... (only when the suffix is a version/path prefix).
  while (origin !== previous) {
    previous = origin;

    const match = origin.match(/\/(?:api\/)?v\d+$/i) || origin.match(/\/api$/i);
    if (!match) break;

    stripped = `${match[0]}${stripped}`;
    origin = origin.slice(0, -match[0].length).replace(/\/+$/, '');
  }

  // Only warn during prerender/build; keep the browser console clean.
  if (stripped && typeof window === 'undefined') {
    console.warn(
      `[api] NEXT_PUBLIC_API_URL should be the API origin only. ` +
        `Ignoring "${stripped}" in "${raw}" because request paths already start with /v1.`
    );
  }

  return origin || DEFAULT_API_ORIGIN;
}

export const API_BASE = normalizeApiOrigin(process.env.NEXT_PUBLIC_API_URL);

export function apiUrl(path) {
  if (!path) return API_BASE;
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);
const MAX_ATTEMPTS = 3;

// The API runs on a free Render instance that can cold-start for ~30s. Retry
// network errors and gateway/5xx responses, but never a 4xx (a 404 means the
// URL is wrong and retrying only slows the build down).
async function fetchWithRetry(url, options) {
  let lastError;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(url, options);
      if (!RETRYABLE_STATUS.has(response.status) || attempt === MAX_ATTEMPTS) {
        return response;
      }
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
      if (attempt === MAX_ATTEMPTS) break;
    }

    await new Promise((resolve) => setTimeout(resolve, 750 * attempt));
  }

  throw lastError;
}

export async function fetchJson(path, options) {
  const url = apiUrl(path);
  let response;

  try {
    response = await fetchWithRetry(url, options);
  } catch (error) {
    throw new Error(`Network error calling ${url}: ${error.message}`);
  }

  if (!response.ok) {
    let message = `HTTP ${response.status}`;

    try {
      const body = await response.json();
      if (body?.message) message = `${message} ${body.message}`;
    } catch (error) {
      // The error response was not JSON; keep the status-based message.
    }

    // Including the URL is what turns "Not found" into an actionable error.
    throw new Error(`${message} for ${url}`);
  }

  return response.json();
}

export class ApiError extends Error {
  constructor(message, status, errorCode, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errorCode = errorCode;
    if (details !== undefined) this.details = details;
  }
}

/**
 * JSON request with the standard error shape ({ code, errorCode, message })
 * mapped onto ApiError, so callers can branch on `status`/`errorCode`.
 */
export async function apiRequest(
  path,
  { method = 'GET', body, token, headers = {}, ...rest } = {}
) {
  const url = apiUrl(path);
  const hasBody = body !== undefined;
  const isFormData =
    hasBody && typeof FormData !== 'undefined' && body instanceof FormData;
  let response;

  try {
    response = await fetchWithRetry(url, {
      ...rest,
      method,
      headers: {
        Accept: 'application/json',
        // FormData must carry the browser-generated multipart boundary, so do
        // not set Content-Type for it. JSON requests are serialised below.
        ...(hasBody && !isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: hasBody ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });
  } catch (error) {
    throw new ApiError(
      `Network error calling ${url}: ${error.message}`,
      0,
      'NETWORK_ERROR'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    throw new ApiError(
      payload?.message || `Request failed with status ${response.status}`,
      response.status,
      payload?.errorCode,
      payload?.details
    );
  }

  return payload;
}
