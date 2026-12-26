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
  `script-src 'self' 'unsafe-inline' https://api.mapbox.com https://*.channel.io https://*.channel.app https://*.sentry-cdn.com${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline' https://api.mapbox.com",
  "img-src 'self' data: blob: https://images.unsplash.com https://res.cloudinary.com https://ui-avatars.com https://*.mapbox.com https://*.tiles.mapbox.com https://*.channel.io https://*.channel.app https://*.cdninstagram.com",
  "font-src 'self' data: https://*.channel.io https://*.channel.app",
  "media-src 'self' blob: https://res.cloudinary.com https://cdn.channel.io",
  `connect-src 'self' ${API_ORIGIN} https://api.mapbox.com https://events.mapbox.com https://*.tiles.mapbox.com https://*.channel.io https://*.channel.app https://*.sentry.io wss://*.channel.io wss://*.front-ws.channel.io wss://*.desk-ws.channel.io${isDev ? ' ws: http://localhost:*' : ''}`,
  "frame-src https://*.channel.io https://*.channel.app",
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  "manifest-src 'self'",
  // React attaches listeners in JS, so inline event-handler attributes are
  // never needed and are a common injection target.
  "script-src-attr 'none'",
  'report-uri /api/csp-report',
  'report-to csp',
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
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
  { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
  {
    key: 'Report-To',
    value: JSON.stringify({
      group: 'csp',
      max_age: 10800,
      endpoints: [{ url: '/api/csp-report' }],
    }),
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
  experimental: {
    cssChunking: true,
  },
  reactStrictMode: true,
  // Workspace packages are shipped as source so the design tokens and client
  // helpers stay in one place across the two apps.
  transpilePackages: ['@visit-zimbabwe/ui', '@visit-zimbabwe/shared'],
  images: {
    // Let Cloudinary/Unsplash return exactly the width the layout requests
    // instead of round-tripping every photo through the Node optimiser.
    loader: 'custom',
    loaderFile: './lib/image-loader.js',
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'ui-avatars.com' },
    ],
    minimumCacheTTL: 60 * 60 * 24,
    qualities: [75, 90, 95, 100],
  },
  poweredByHeader: false,
  env: {
    // Inlined at build time; used for Sentry release/environment tags.
    NEXT_PUBLIC_RELEASE:
      process.env.NEXT_PUBLIC_RELEASE || process.env.VERCEL_GIT_COMMIT_SHA || '',
    NEXT_PUBLIC_ENVIRONMENT:
      process.env.NEXT_PUBLIC_ENVIRONMENT ||
      process.env.VERCEL_ENV ||
      (process.env.NODE_ENV === 'production' ? 'production' : 'development'),
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        // Ticket pages hold private support content and are reached through
        // an emailed token fragment. Never cache or pass the URL as a referrer.
        source: '/support/tickets/:ticketId',
        headers: [
          { key: 'Cache-Control', value: 'no-store' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
      {
        // The invoice share token is a bearer secret. Keep shared-invoice
        // pages and their public BFF out of caches and stop the token
        // travelling as a Referer.
        source: '/invoice/:token*',
        headers: [
          { key: 'Cache-Control', value: 'no-store' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
      {
        source: '/api/public/invoices/:token*',
        headers: [
          { key: 'Cache-Control', value: 'no-store' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
