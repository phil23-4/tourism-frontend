// Minimal cookie helpers.
//
// The previous implementation used `js-cookie`, which carries an unfixed
// high-severity advisory (per-instance prototype hijack in `assign()`). These
// helpers cover the only operations the app needs (read, write with an expiry,
// delete) and make the security attributes explicit at every call site.

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function isBrowser() {
  return typeof document !== 'undefined' && typeof document.cookie === 'string';
}

// Returns the decoded value, or null when the cookie is absent.
export function getCookie(name) {
  if (!isBrowser() || !name) return null;

  const prefix = `${encodeURIComponent(name)}=`;
  const parts = document.cookie ? document.cookie.split('; ') : [];

  for (const part of parts) {
    if (!part.startsWith(prefix)) continue;

    const raw = part.slice(prefix.length);

    try {
      return decodeURIComponent(raw);
    } catch (error) {
      // A malformed cookie should not crash the app; return the raw value.
      return raw;
    }
  }

  return null;
}

// `days` is a number of days from now; omit it for a session cookie.
// Pass `secure: true` in production so the cookie is never sent over HTTP.
export function setCookie(
  name,
  value,
  { days, path = '/', sameSite = 'Lax', secure = false } = {}
) {
  if (!isBrowser() || !name) return;

  const attributes = [
    `${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`,
    `Path=${path}`,
    `SameSite=${sameSite}`,
  ];

  if (typeof days === 'number' && Number.isFinite(days)) {
    attributes.push(`Expires=${new Date(Date.now() + days * ONE_DAY_MS).toUTCString()}`);
  }

  if (secure) attributes.push('Secure');

  document.cookie = attributes.join('; ');
}

export function removeCookie(name, { path = '/' } = {}) {
  if (!isBrowser() || !name) return;

  document.cookie = [
    `${encodeURIComponent(name)}=`,
    `Path=${path}`,
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
    'SameSite=Lax',
  ].join('; ');
}
