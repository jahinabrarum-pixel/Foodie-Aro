import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendly = `Database access issue (${parsed.operationType || 'read'} on ${parsed.path || 'record'}): ${parsed.error}`;
        }
      } catch {
        // Non-JSON error message
      }

      return (
        <div className="min-h-screen bg-[#FDF8F2] flex items-center justify-center px-6 py-12">
          <div className="max-w-lg w-full bg-white border border-[#EFE6DA] rounded-3xl p-8 shadow-foodi-card text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF1E5] text-[#FF6B1A] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#1E1B18] font-display mb-2">Something interrupted this view</h1>
            <p className="text-sm text-[#6B6259] mb-6 leading-relaxed break-words">{friendly}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#FF6B1A] text-white text-sm font-semibold hover:bg-[#EA580C] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Return to Foodie Aro
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
