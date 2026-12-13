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
      <div className="min-h-screen flex items-center justify-center bg-dark px-6 py-24">
        <div className="max-w-md text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-yellow-500">
            Something went wrong
          </p>
          <h1 className="mt-4 text-3xl font-bold text-white">
            We could not load this page
          </h1>
          <p className="mt-4 text-gray-300">
            The error has been reported. Reload the page, or head back to the
            homepage to keep exploring Zimbabwe.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-md bg-yellow-500 px-5 py-3 font-medium text-black hover:bg-yellow-400"
            >
              Reload page
            </button>
            <Link
              href="/"
              className="rounded-md border border-gray-600 px-5 py-3 font-medium text-gray-100 hover:border-gray-400"
            >
              Go to homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }
}
