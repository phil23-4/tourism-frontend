// Admin-side session helpers.
//
// The admin is deployed on its own origin, so it must not share cookie names
// with the public site: every cookie is prefixed `admin_`, scoped to Path=/ and
// sent SameSite=Strict. Tokens remain HttpOnly; only the non-sensitive
// `admin_user` cookie is readable by the UI to render the shell.

export const ADMIN_ACCESS_COOKIE = 'admin_jwt';
export const ADMIN_REFRESH_COOKIE = 'admin_refresh';
export const ADMIN_USER_COOKIE = 'admin_user';

export const ADMIN_ACCESS_MAX_AGE = 15 * 60; // 15 minutes
export const ADMIN_REFRESH_MAX_AGE = 7 * 24 * 60 * 60; // 7 days

function isProduction() {
  return process.env.NODE_ENV === 'production';
}

function serializeCookie(name, value, { maxAge, httpOnly = true } = {}) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${maxAge}`,
    'SameSite=Strict',
  ];

  if (httpOnly) parts.push('HttpOnly');
  if (isProduction()) parts.push('Secure');

  return parts.join('; ');
}

export function toAdminUser(user) {
  if (!user || typeof user !== 'object' || user.role !== 'admin') return null;

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: 'admin',
  };
}

export function buildAdminSessionCookies({ accessToken, refreshToken, user } = {}) {
  const cookies = [];

  if (accessToken) {
    cookies.push(
      serializeCookie(ADMIN_ACCESS_COOKIE, accessToken, {
        maxAge: ADMIN_ACCESS_MAX_AGE,
      })
    );
  }

  if (refreshToken) {
    cookies.push(
      serializeCookie(ADMIN_REFRESH_COOKIE, refreshToken, {
        maxAge: ADMIN_REFRESH_MAX_AGE,
      })
    );
  }

  if (user) {
    cookies.push(
      serializeCookie(ADMIN_USER_COOKIE, JSON.stringify(toAdminUser(user)), {
        maxAge: ADMIN_REFRESH_MAX_AGE,
        // Readable by the UI so the shell can render the signed-in admin.
        httpOnly: false,
      })
    );
  }

  return cookies;
}

export function buildClearAdminCookies() {
  return [ADMIN_ACCESS_COOKIE, ADMIN_REFRESH_COOKIE, ADMIN_USER_COOKIE].map((name) =>
    serializeCookie(name, '', { maxAge: 0 })
  );
}

export function setAdminSessionCookies(res, session) {
  res.setHeader('Set-Cookie', buildAdminSessionCookies(session));
}

export function clearAdminSessionCookies(res) {
  res.setHeader('Set-Cookie', buildClearAdminCookies());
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

export function readAdminSession(req) {
  const jar = parseCookieHeader(req?.headers?.cookie || '');
  let user = null;

  if (jar[ADMIN_USER_COOKIE]) {
    try {
      user = toAdminUser(JSON.parse(jar[ADMIN_USER_COOKIE]));
    } catch (error) {
      user = null;
    }
  }

  return {
    accessToken: jar[ADMIN_ACCESS_COOKIE] || null,
    refreshToken: jar[ADMIN_REFRESH_COOKIE] || null,
    user,
  };
}

export function hasAdminSession(session) {
  return Boolean(session?.user && (session.accessToken || session.refreshToken));
}
