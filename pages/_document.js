import { Head, Html, Main, NextScript } from 'next/document';

// The single-locale i18n config was removed, so Next no longer sets `lang`
// automatically. Without this the document has no declared language.
export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <link
          rel="preload"
          href="/fonts/instrument-sans-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
