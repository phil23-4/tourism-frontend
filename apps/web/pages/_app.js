import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import '../styles/global.css';
import ErrorBoundary from '../components/common/ErrorBoundary';
import RouteProgress from '../components/common/RouteProgress';
import ChannelTalkProvider from '../components/common/ChannelTalkProvider';
import { captureException, reportWebVitals as reportVitals } from '../lib/monitoring';

export function reportWebVitals(metric) {
  reportVitals(metric);
}

function MyApp({ Component, pageProps }) {
  useEffect(() => {
    import('preline');
  }, []);

  useEffect(() => {
    const onError = (event) => {
      // Resource load failures (images, scripts) have no `error`; ignore them
      // rather than flooding the error stream with third-party noise.
      if (!event.error) return;

      captureException(event.error, { source: 'window.error' });
    };

    const onUnhandledRejection = (event) => {
      const reason =
        event.reason instanceof Error ? event.reason : new Error(String(event.reason));
      captureException(reason, { source: 'unhandledrejection' });
    };

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <Component {...pageProps} />
        <RouteProgress />
        <ChannelTalkProvider />
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default MyApp;
