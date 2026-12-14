// components/layout.js
import Head from 'next/head';
import Navbar from '../Navbar/nav';
import Footer from '../Footer/footer';
import CookieConsent from '../CookieConsent';
import WishlistToast from '../WishlistToast';

export default function Layout({
  children,
  isTransparent = false,
  NavBarComponent = Navbar,
}) {
  return (
    <>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#ffffff" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <link rel="icon" href="/favicon.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
      </Head>
      <div className="flex min-h-screen flex-col bg-paper">
        {/* <Navbar isTransparent={isTransparent} /> */}
        {NavBarComponent && <NavBarComponent isTransparent={isTransparent} />}

        <main
          className="flex-grow relative"
          id="content"
          role="main"
          tabIndex="-1"
        >
          {children}
        </main>
        <Footer />
      </div>
      <CookieConsent />
      <WishlistToast />
    </>
  );
}
