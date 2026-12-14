// Browser-side helper for the same-origin account BFF routes. Auth tokens stay
// inside HttpOnly cookies, so the page only ever talks to /api/account*.

export async function accountRequest(url, { method = 'GET', body } = {}) {
  let response;

  try {
    response = await fetch(url, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    const networkError = new Error(
      'We could not reach the server. Check your connection and try again.'
    );
    networkError.status = 0;
    throw networkError;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const requestError = new Error(
      payload?.message || 'Something went wrong. Please try again.'
    );
    requestError.status = response.status;
    requestError.errors = payload?.errors;
    throw requestError;
  }

  return payload;
}
