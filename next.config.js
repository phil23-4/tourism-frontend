/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  i18n: { locales: ['en'], defaultLocale: 'en' },
  images: { domains: ['images.unsplash.com', 'res.cloudinary.com'] },
  poweredByHeader: false,
};

module.exports = nextConfig;
