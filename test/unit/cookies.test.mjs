import test from 'node:test';
import assert from 'node:assert/strict';

// lib/cookies.js talks to `document.cookie`; swap in a jar before importing.
function installCookieJar() {
  let jar = [];
  let lastRaw = null;

  globalThis.document = {
    get cookie() {
      return jar.join('; ');
    },
    set cookie(raw) {
      lastRaw = raw;
      const [pair, ...attributes] = String(raw).split('; ');
      const [name] = pair.split('=');
      const expired = attributes.some((attribute) =>
        attribute.startsWith('Expires=Thu, 01 Jan 1970')
      );

      jar = jar.filter((entry) => entry.split('=')[0] !== name);
      if (!expired) jar.push(pair);
    },
  };

  return {
    get lastRaw() {
      return lastRaw;
    },
  };
}

test('getCookie returns null when the cookie is absent', async () => {
  installCookieJar();
  const { getCookie } = await import('../../lib/cookies.js');

  assert.equal(getCookie('jwt'), null);
  assert.equal(getCookie(''), null);
});

test('setCookie writes encoded values with security attributes', async () => {
  const jar = installCookieJar();
  const { getCookie, setCookie } = await import('../../lib/cookies.js');

  setCookie('user', JSON.stringify({ name: 'Tendai Moyo' }), {
    days: 30,
    sameSite: 'Lax',
    secure: true,
  });

  assert.deepEqual(JSON.parse(getCookie('user')), { name: 'Tendai Moyo' });
  assert.match(jar.lastRaw, /Path=\//);
  assert.match(jar.lastRaw, /SameSite=Lax/);
  assert.match(jar.lastRaw, /Secure/);
  assert.match(jar.lastRaw, /Expires=/);
});

test('setCookie omits Secure when not requested', async () => {
  const jar = installCookieJar();
  const { setCookie } = await import('../../lib/cookies.js');

  setCookie('jwt', 'token', { days: 1 });

  assert.doesNotMatch(jar.lastRaw, /Secure/);
});

test('removeCookie deletes the cookie', async () => {
  installCookieJar();
  const { getCookie, removeCookie, setCookie } = await import('../../lib/cookies.js');

  setCookie('jwt', 'token', { days: 1 });
  assert.equal(getCookie('jwt'), 'token');

  removeCookie('jwt');
  assert.equal(getCookie('jwt'), null);
});

test('getCookie tolerates a malformed encoded value', async () => {
  globalThis.document = { cookie: 'broken=%E0%A4%A' };
  const { getCookie } = await import('../../lib/cookies.js');

  assert.equal(getCookie('broken'), '%E0%A4%A');
});
