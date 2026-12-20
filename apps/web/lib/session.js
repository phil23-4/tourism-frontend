// Server-side session helpers.
//
// Tokens are stored in HttpOnly, Secure cookies set by the same-origin
// /api/session/* routes. Browser JavaScript can only read the non-sensitive
// `user` cookie used to render the signed-in state.

export const ACCESS_COOKIE = 'jwt';
export const REFRESH_COOKIE = 'refresh';
export const USER_COOKIE = 'user';

export const ACCESS_MAX_AGE = 30 * 60; // 30 minutes
export const REFRESH_MAX_AGE = 30 * 24 * 60 * 60; // 30 days

function isProduction() {
  return process.env.NODE_ENV === 'production';
}

function serializeCookie(name, value, { maxAge, httpOnly = true } = {}) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${maxAge}`,
    'SameSite=Lax',
  ];

  if (httpOnly) parts.push('HttpOnly');
  if (isProduction()) parts.push('Secure');

  return parts.join('; ');
}

export function toPublicUser(user) {
  if (!user || typeof user !== 'object') return null;

  const publicUser = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
  };

  // The API issues tokens but blocks every account route with
  // MFA_ENROLLMENT_REQUIRED when the account's role requires MFA and it has
  // not been enrolled yet. Remember the gate in the readable session cookie so
  // account pages can route to setup instead of flashing an error state. The
  // API remains the enforcing layer.
  if (user.mfaEnrollmentRequired === true) {
    publicUser.mfaEnrollmentRequired = true;
  }

  return publicUser;
}

export function isMfaEnrollmentRequired(user) {
  return Boolean(user && user.mfaEnrollmentRequired === true);
}

export function buildSessionCookies({ accessToken, refreshToken, user } = {}) {
  const cookies = [];

  if (accessToken) {
    cookies.push(serializeCookie(ACCESS_COOKIE, accessToken, { maxAge: ACCESS_MAX_AGE }));
  }

  if (refreshToken) {
    cookies.push(serializeCookie(REFRESH_COOKIE, refreshToken, { maxAge: REFRESH_MAX_AGE }));
  }

  if (user) {
    cookies.push(
      serializeCookie(USER_COOKIE, JSON.stringify(toPublicUser(user)), {
        maxAge: REFRESH_MAX_AGE,
        // Readable by the UI so the navbar can render the signed-in user.
        httpOnly: false,
      })
    );
  }

  return cookies;
}

export function buildClearCookies() {
  return [ACCESS_COOKIE, REFRESH_COOKIE, USER_COOKIE].map((name) =>
    serializeCookie(name, '', { maxAge: 0 })
  );
}

export function setSessionCookies(res, session) {
  res.setHeader('Set-Cookie', buildSessionCookies(session));
}

// Add cookies without replacing ones a route already set (for example tokens
// refreshed earlier in the same request).
export function appendSessionCookies(res, session) {
  const previous =
    typeof res.getHeader === 'function' ? res.getHeader('Set-Cookie') : undefined;
  const existing = Array.isArray(previous)
    ? previous
    : previous
      ? [String(previous)]
      : [];

  res.setHeader('Set-Cookie', [...existing, ...buildSessionCookies(session)]);
}

export function clearSessionCookies(res) {
  res.setHeader('Set-Cookie', buildClearCookies());
}

export function parseCookieHeader(header = '') {
  const jar = {};

  for (const part of String(header).split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;

    const name = part.slice(0, index).trim();
    const raw = part.slice(index + 1).trim();

    if (!name) continue;

    try {
      jar[name] = decodeURIComponent(raw);
    } catch (error) {
      jar[name] = raw;
    }
  }

  return jar;
}

export function readSession(req) {
  const jar = parseCookieHeader(req?.headers?.cookie || '');
  let user = null;

  if (jar[USER_COOKIE]) {
    try {
      user = toPublicUser(JSON.parse(jar[USER_COOKIE]));
    } catch (error) {
      user = null;
    }
  }

  return {
    accessToken: jar[ACCESS_COOKIE] || null,
    refreshToken: jar[REFRESH_COOKIE] || null,
    user,
  };
}
