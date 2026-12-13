import Head from 'next/head';
import { useRouter } from 'next/router';

import {
  DEFAULT_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  summarize,
} from '../../lib/seo';

export { SITE_NAME, SITE_URL, absoluteUrl, summarize };

// Shared metadata. `path` defaults to the current route so canonical URLs are
// correct without every page repeating the logic.
export default function Seo({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  image = '/images/og-image.jpg',
  type = 'website',
  noindex = false,
  jsonLd,
}) {
  const router = useRouter();
  const canonicalPath = path || (router?.asPath ? router.asPath.split('?')[0] : '/');
  const canonical = absoluteUrl(canonicalPath);
  const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} | Discover the Beauty of Africa`;
  const imageUrl = absoluteUrl(image);

  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />
      <meta name="robots" content={noindex ? 'noindex, nofollow' : 'index, follow'} />

      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:image:alt" content={fullTitle} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageUrl} />

      <meta name="theme-color" content="#111827" />

      {jsonLd && (
        <script
          type="application/ld+json"
          // JSON.stringify output is escaped so it cannot break out of the tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      )}
    </Head>
  );
}
