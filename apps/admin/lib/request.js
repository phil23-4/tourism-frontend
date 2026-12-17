// Request helpers shared by the API routes.

export function getClientIp(req) {
  const forwarded = req?.headers?.['x-forwarded-for'];

  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }

  return req?.socket?.remoteAddress || 'unknown';
}

// Same-origin check for state-changing requests. Browsers send Origin on POST;
// a missing Origin (server-to-server, curl) is allowed because it cannot be a
// cross-site browser request.
export function isSameOriginRequest(req) {
  const origin = req?.headers?.origin;

  if (!origin) return true;

  const host = req?.headers?.['x-forwarded-host'] || req?.headers?.host;

  if (!host) return false;

  try {
    const originUrl = new URL(origin);
    const originHost = originUrl.host;
    const forwardedProto = req?.headers?.['x-forwarded-proto'];

    if (originHost !== host) return false;

    // When the proxy tells us the external protocol, enforce it matches.
    if (forwardedProto && originUrl.protocol !== `${forwardedProto}:`) return false;

    return true;
  } catch (error) {
    return false;
  }
}
