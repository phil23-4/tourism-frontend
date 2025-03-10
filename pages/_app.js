import { useEffect } from 'react';
import '../styles/global.css';
import { Router as router } from 'next/router';

export function reportWebVitals(metric) {
  console.log(metric);
}

function MyApp({ Component, pageProps }) {
  useEffect(() => {
    import('preline');
  }, []);

  return <Component {...pageProps} />;
}

export default MyApp;
