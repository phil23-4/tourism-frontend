import { Component } from 'react';
import Link from 'next/link';
import { captureException } from '../../lib/monitoring';

// Catches render-time errors in the page tree so a single bad component does
// not leave the user with a blank screen.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    captureException(error, {
      boundary: 'app',
      componentStack: info?.componentStack,
    });
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-paper px-6 py-24">
        <div className="max-w-md text-center">
          <p className="eyebrow justify-center">
            Something went wrong
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-ink">
            We could not load this page
          </h1>
          <p className="mt-4 text-ink-soft">
            The error has been reported. Reload the page, or head back to the
            homepage to keep exploring Zimbabwe.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-dark"
            >
              Reload page
            </button>
            <Link
              href="/"
              className="btn-outline"
            >
              Go to homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }
}
