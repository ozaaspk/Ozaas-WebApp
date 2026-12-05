import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('OZAAS ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage =
        'Something went wrong while loading this section. Please refresh and try again.';
      try {
        const parsed = JSON.parse(this.state.errorMessage) as { error?: string };
        if (parsed?.error) {
          friendlyMessage =
            'We could not complete that account or order request. Please try signing in again.';
        }
      } catch {
        // Non-JSON error
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] dark:bg-[#071A1B] px-4 py-12 text-center">
          <div className="max-w-md rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-7 shadow-lg">
            <h1 className="font-display text-xl font-bold text-[#112425] dark:text-[#FAF9F6]">
              OZAAS — Ideas Life
            </h1>
            <p className="mt-2.5 text-sm text-gray-600 dark:text-[#FAF9F6]/75">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 min-h-[44px] rounded-xl bg-emerald-luxury px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95"
            >
              Reload OZAAS
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
