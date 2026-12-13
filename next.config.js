/** @type {import('next').NextConfig} */

const DEFAULT_API_ORIGIN = 'https://api-tourism.onrender.com';

function apiOrigin(value) {
  try {
    return new URL((value || DEFAULT_API_ORIGIN).trim()).origin;
  } catch (error) {
    return DEFAULT_API_ORIGIN;
  }
}

const API_ORIGIN = apiOrigin(process.env.NEXT_PUBLIC_API_URL);
const isDev = process.env.NODE_ENV !== 'production';

// `'unsafe-inline'` is required until the inline bootstrap/style output is
// nonced (tracked in PRODUCTION_READINESS.md). The value here is the network
// egress allow-list: unknown exfiltration targets stay blocked.
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  `script-src 'self' 'unsafe-inline' https://api.mapbox.com${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline' https://api.mapbox.com",
  "img-src 'self' data: blob: https://images.unsplash.com https://res.cloudinary.com https://ui-avatars.com https://*.mapbox.com https://*.tiles.mapbox.com",
  "font-src 'self' data:",
  "media-src 'self' blob: https://res.cloudinary.com",
  `connect-src 'self' ${API_ORIGIN} https://api.mapbox.com https://events.mapbox.com https://*.tiles.mapbox.com${isDev ? ' ws: http://localhost:*' : ''}`,
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  "manifest-src 'self'",
]
  .concat(isDev ? [] : ["upgrade-insecure-requests"])
  .join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), payment=(), geolocation=(self)',
  },
];

if (!isDev) {
  securityHeaders.push({
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  });
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  i18n: { locales: ['en'], defaultLocale: 'en' },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'ui-avatars.com' },
    ],
    minimumCacheTTL: 60 * 60 * 24,
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
};

module.exports = nextConfig;
