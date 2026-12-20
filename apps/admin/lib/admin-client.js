// Browser-side fetch wrapper for same-origin admin BFF routes.
//
// It accepts JSON or FormData bodies, never stores tokens, and normalises the
// API's `{ ok, message, errorCode, errors }` failures into Error objects the
// admin UI can render. Routing decisions (for example 401 -> /signin) stay with
// the caller because only the page knows the current navigation context.

export class AdminClientError extends Error {
  constructor(message, { status = 0, errorCode, errors, details } = {}) {
    super(message);
    this.name = 'AdminClientError';
    this.status = status;

    if (errorCode) this.errorCode = errorCode;
    if (errors) this.errors = errors;
    if (details !== undefined) this.details = details;
  }
}

function isFormData(body) {
  return typeof FormData !== 'undefined' && body instanceof FormData;
}

export async function adminRequest(
  url,
  { method = 'GET', body, headers = {}, signal } = {}
) {
  const multipart = body !== undefined && isFormData(body);
  let response;

  try {
    response = await fetch(url, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && !multipart
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...headers,
      },
      body:
        body === undefined
          ? undefined
          : multipart
            ? body
            : JSON.stringify(body),
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;

    throw new AdminClientError(
      'We could not reach the server. Check your connection and try again.',
      { status: 0, errorCode: 'NETWORK_ERROR' }
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const payload =
    response.status === 204 || !contentType.includes('application/json')
      ? null
      : await response.json().catch(() => null);

  if (!response.ok) {
    throw new AdminClientError(
      payload?.message || 'Something went wrong. Please try again.',
      {
        status: response.status,
        errorCode: payload?.errorCode,
        errors: payload?.errors,
        details: payload?.details,
      }
    );
  }

  return payload;
}
