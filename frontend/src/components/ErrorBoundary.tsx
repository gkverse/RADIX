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
          style={{ background: 'var(--bg-base, #0b0e14)' }}
        >
          <div
            className="max-w-md w-full p-8 rounded-2xl text-center"
            style={{
              background: 'var(--bg-card, #141923)',
              border: '1px solid rgba(242, 109, 109, 0.25)',
            }}
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-5"
              style={{ background: 'rgba(242, 109, 109, 0.12)', border: '1px solid rgba(242, 109, 109, 0.25)' }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f26d6d" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>

            <h1 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary, #f1f5f9)' }}>
              Something went wrong
            </h1>
            <p className="text-sm mb-4" style={{ color: 'var(--text-muted, #64748b)' }}>
              An unexpected error occurred. Please try refreshing the page.
            </p>

            {this.state.error && (
              <div
                className="text-left mb-5 p-3 rounded-xl font-mono text-xs overflow-x-auto"
                style={{
                  background: '#0e121a',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  color: 'var(--text-secondary, #94a3b8)',
                }}
              >
                {this.state.error.message}
              </div>
            )}

            <button
              onClick={() => window.location.reload()}
              className="btn btn-primary"
            >
              Refresh Page
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
