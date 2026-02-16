import React, { ReactElement, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactElement;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState;
  public props: ErrorBoundaryProps;
  public setState: (state: Partial<ErrorBoundaryState>, callback?: () => void) => void;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  private reset = () => {
    this.setState({ hasError: false, error: null });
  };

  private goHome = () => {
    window.location.hash = '#/';
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.fallback) {
      return this.props.fallback;
    }

    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-premium-lg w-full max-w-md p-8 text-center space-y-4" role="alert">
          <div className="flex justify-center">
            <div className="p-3 bg-red-500/15 rounded-full">
              <svg className="w-8 h-8 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
          </div>
          <h1 className="text-2xl font-bold text-strong">Something went wrong</h1>
          <p className="text-sm text-glass-muted">Please try again or return to the home screen.</p>
          {this.state.error && import.meta.env.DEV && (
            <div className="p-3 bg-red-500/10 border border-red-500/25 rounded-lg">
              <p className="text-xs font-mono text-red-600 break-all">{this.state.error.message}</p>
            </div>
          )}
          <div className="space-y-3">
            <button
              onClick={this.reset}
              className="w-full px-4 py-2 bg-brand-500 hover:bg-brand-600 text-on-accent font-semibold rounded-lg transition-colors"
            >
              Try Again
            </button>
            <button
              onClick={this.goHome}
              className="w-full px-4 py-2 bg-glass-200 hover:bg-glass-300 text-strong font-semibold rounded-lg transition-colors"
            >
              Go Home
            </button>
          </div>
        </div>
      </div>
    );
  }
}


