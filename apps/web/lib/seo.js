// Pure SEO helpers (no Next.js imports) so they can be unit tested.

export const SITE_NAME = 'Visit Zimbabwe';

const DEFAULT_SITE_URL =
  process.env.NODE_ENV === 'development'
    ? 'http://localhost:3000'
    : 'https://toursism-frontend.vercel.app';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');

export const DEFAULT_DESCRIPTION =
  "Discover Zimbabwe's natural wonders, rich culture, and unforgettable experiences — from Victoria Falls to safaris and World Heritage sites.";

export function absoluteUrl(value = '/', siteUrl = SITE_URL) {
  if (!value) return siteUrl;
  if (/^https?:\/\//i.test(value)) return value;
  return `${siteUrl}${value.startsWith('/') ? value : `/${value}`}`;
}

export function summarize(value, max = 160) {
  const text = String(value || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

// Static, indexable routes. Coming-soon/noindex pages are intentionally absent.
export const STATIC_SITEMAP_PATHS = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/attractions', changefreq: 'daily', priority: '0.9' },
  { path: '/tours', changefreq: 'daily', priority: '0.9' },
  { path: '/about', changefreq: 'monthly', priority: '0.6' },
  { path: '/contact', changefreq: 'yearly', priority: '0.5' },
  { path: '/support', changefreq: 'monthly', priority: '0.5' },
  { path: '/gift-cards', changefreq: 'monthly', priority: '0.6' },
  { path: '/getting-here', changefreq: 'monthly', priority: '0.6' },
  { path: '/plan', changefreq: 'monthly', priority: '0.7' },
  { path: '/visa-information', changefreq: 'monthly', priority: '0.6' },
  { path: '/practical-information', changefreq: 'monthly', priority: '0.6' },
  { path: '/weather', changefreq: 'weekly', priority: '0.5' },
  { path: '/why-invest', changefreq: 'monthly', priority: '0.6' },
  { path: '/special-economic-zones', changefreq: 'monthly', priority: '0.6' },
  { path: '/meet-in-zim', changefreq: 'monthly', priority: '0.6' },
  { path: '/terms', changefreq: 'yearly', priority: '0.3' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.3' },
  { path: '/cookies', changefreq: 'yearly', priority: '0.3' },
];

export function escapeXml(value) {
  return String(value).replace(/[<>&'"]/g, (character) => {
    switch (character) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case "'":
        return '&apos;';
      default:
        return '&quot;';
    }
  });
}

function sitemapEntry({ path, changefreq = 'weekly', priority = '0.7', lastmod }, siteUrl) {
  return [
    '  <url>',
    `    <loc>${escapeXml(`${siteUrl}${path}`)}</loc>`,
    lastmod ? `    <lastmod>${escapeXml(lastmod)}</lastmod>` : null,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    '  </url>',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildSitemap({ attractions = [], tours = [], siteUrl = SITE_URL } = {}) {
  const attractionEntries = attractions
    .filter((attraction) => attraction?.slug)
    .map((attraction) =>
      sitemapEntry(
        {
          path: `/attractions/${attraction.slug}`,
          lastmod: (attraction.updatedAt || attraction.createdAt || '').slice(0, 10) || undefined,
          priority: '0.8',
        },
        siteUrl
      )
    );

  const tourEntries = tours
    .filter((tour) => tour?.slug)
    .map((tour) =>
      sitemapEntry(
        {
          path: `/tours/${tour.slug}`,
          lastmod: (tour.updatedAt || tour.createdAt || '').slice(0, 10) || undefined,
          priority: '0.8',
        },
        siteUrl
      )
    );

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...STATIC_SITEMAP_PATHS.map((route) => sitemapEntry(route, siteUrl)),
    ...attractionEntries,
    ...tourEntries,
    '</urlset>',
    '',
  ].join('\n');
}

export const ROBOTS_DISALLOW = [
  '/api/',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/restore-account',
  '/account/',
  '/support/tickets/',
  '/profile',
  '/saved',
];

export function buildRobots({ siteUrl = SITE_URL } = {}) {
  return [
    'User-agent: *',
    'Allow: /',
    ...ROBOTS_DISALLOW.map((path) => `Disallow: ${path}`),
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n');
}
