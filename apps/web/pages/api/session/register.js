import { apiRequest } from '@visit-zimbabwe/shared/api';
import { checkAuthRateLimit } from '../../../lib/auth-rate-limit.js';
import { captureException } from '../../../lib/monitoring.js';
import { getClientIp, isSameOriginRequest } from '../../../lib/request.js';
import { setSessionCookies, toPublicUser } from '../../../lib/session.js';
import { validateNewPassword } from '../../../lib/password.js';
import { isValidEmail, normalizeText } from '../../../lib/validation.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  if (!isSameOriginRequest(req)) {
    return res.status(403).json({ ok: false, message: 'Cross-origin request refused' });
  }

  const rate = await checkAuthRateLimit(`register:${getClientIp(req)}`);

  if (rate.limited) {
    res.setHeader('Retry-After', String(Math.max(1, Math.ceil(rate.retryAfterMs / 1000))));
    return res.status(429).json({ ok: false, message: 'Too many attempts. Try again shortly.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : null;

  if (!body) {
    return res.status(400).json({ ok: false, message: 'Invalid request body' });
  }

  const username = normalizeText(body.username);
  const email = normalizeText(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!username || username.length < 3 || username.length > 30) {
    return res.status(400).json({ ok: false, message: 'Username must be 3-30 characters' });
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({ ok: false, message: 'Enter a valid email address' });
  }

  const passwordCheck = validateNewPassword(password);

  if (!passwordCheck.valid) {
    return res.status(400).json({
      ok: false,
      message: `${passwordCheck.message}.`,
    });
  }

  try {
    const data = await apiRequest('/v1/auth/register', {
      method: 'POST',
      body: { username, email, password },
    });

    const accessToken = data?.tokens?.access?.token;
    const refreshToken = data?.tokens?.refresh?.token;

    if (accessToken && refreshToken) {
      const user = toPublicUser(data.user);
      setSessionCookies(res, { accessToken, refreshToken, user });

      return res.status(200).json({ ok: true, user });
    }

    // Current API: 202 with no tokens. Registration is enumeration-safe, so the
    // response only tells the visitor to check their inbox — it does not say
    // whether an account was created, already exists, or is awaiting restore.
    if (data?.status === 'success' || data?.message) {
      return res.status(202).json({
        ok: true,
        checkEmail: true,
        user: null,
        message: data?.message || 'Check your inbox for the next steps.',
      });
    }

    throw new Error('The API returned an unexpected registration response');
  } catch (error) {
    // Duplicate username/email comes back as a 400 from the API; preserve the
    // message so the sign-up form can explain which field is taken.
    if (error?.status === 400 || error?.status === 409) {
      return res.status(400).json({
        ok: false,
        message: error.message || 'Check your details and try again',
        errorCode: error.errorCode,
      });
    }

    if (error?.status === 429) {
      return res
        .status(429)
        .json({ ok: false, message: 'Too many attempts. Try again shortly.' });
    }

    captureException(error, { route: '/api/session/register' });
    return res
      .status(502)
      .json({ ok: false, message: 'Sign-up is temporarily unavailable. Please try again later.' });
  }
}
