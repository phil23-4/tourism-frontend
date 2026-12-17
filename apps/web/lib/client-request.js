// Browser-side fetch wrapper for same-origin BFF routes.
//
// It accepts JSON or FormData bodies, never stores auth tokens, and normalises
// the API's `{ message, errorCode, errors }` failures into Error objects the
// forms can render.

function isFormData(body) {
  return typeof FormData !== 'undefined' && body instanceof FormData;
}

export async function clientRequest(
  url,
  { method = 'GET', body, headers = {}, signal } = {}
) {
  let response;
  const multipart = body !== undefined && isFormData(body);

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

    const networkError = new Error(
      'We could not reach the server. Check your connection and try again.'
    );
    networkError.status = 0;
    networkError.errorCode = 'NETWORK_ERROR';
    throw networkError;
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    const requestError = new Error(
      payload?.message || 'Something went wrong. Please try again.'
    );
    requestError.status = response.status;
    requestError.errorCode = payload?.errorCode;
    requestError.errors = payload?.errors;
    throw requestError;
  }

  return payload;
}
