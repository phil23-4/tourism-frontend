// components/layout.js
import Head from 'next/head';
import Navbar from '../Navbar/nav';
import Footer from '../Footer/footer';

export default function Layout({
  children,
  isTransparent = false,
  NavBarComponent = Navbar,
}) {
  return (
    <>
      <Head>
        <title>Discover Zimbabwe - Discover the Beauty of Africa</title>
        <meta
          name="description"
          content="Explore the breathtaking attractions and tours in Zimbabwe"
        />

        <meta
          name="description"
          content="Discover Zimbabwe's natural wonders, rich culture, and unforgettable experiences"
        />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"
        />
        <meta name="theme-color" content="#111827" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <link rel="icon" href="/favicon.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
      </Head>
      <div className="min-h-screen flex flex-col bg-dark">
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
    </>
  );
}
