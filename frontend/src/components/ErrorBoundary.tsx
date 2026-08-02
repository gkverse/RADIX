import React from 'react'

interface Props {
  children: React.ReactNode
}

interface State {
  hasError: boolean
  error?: Error
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-screen flex items-center justify-center px-4"
          style={{ background: 'var(--bg-base, #0c0806)' }}
        >
          <div
            className="max-w-md w-full p-8 rounded-xl text-center"
            style={{
              background: 'var(--bg-surface, #1a110c)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
            }}
          >
            {/* Error icon */}
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-5"
              style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.15)' }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>

            <h1
              className="text-xl font-bold mb-2"
              style={{ color: 'var(--text-primary, #f5f0eb)' }}
            >
              Something went wrong
            </h1>
            <p
              className="text-sm mb-4"
              style={{ color: 'var(--text-muted, #6b5c50)' }}
            >
              An unexpected error occurred. Please try refreshing the page.
            </p>

            {this.state.error && (
              <div
                className="text-left mb-5 p-3 rounded-lg font-mono text-xs overflow-x-auto"
                style={{
                  background: 'var(--bg-base, #0c0806)',
                  border: '1px solid rgba(239, 68, 68, 0.1)',
                  color: 'var(--text-muted, #6b5c50)',
                }}
              >
                {this.state.error.message}
              </div>
            )}

            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium text-white"
              style={{ background: 'var(--accent, #e8651a)' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="23 4 23 10 17 10" />
                <path d="M20.49 15a9 9 0 11-2.12-9.36L23 10" />
              </svg>
              Refresh Page
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}