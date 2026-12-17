import { Component } from 'react';
import ErrorState from './ErrorState';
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
      <ErrorState
        code="500"
        title="We could not load this page."
        description="A render error stopped this page from loading. The error has been reported — reload, or head back to the homepage to keep exploring Zimbabwe."
        onReload={() => window.location.reload()}
      />
    );
  }
}
