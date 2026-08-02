import { CopyButton } from './CopyButton'

interface ApiKeyModalProps {
  apiKey: string
  onClose: () => void
}

export function ApiKeyModal({ apiKey, onClose }: ApiKeyModalProps) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className="relative w-full max-w-lg card-static p-8 fade-in-up"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)' }}
      >
        {/* Warning icon */}
        <div className="w-12 h-12 rounded-full bg-[var(--accent-subtle)] flex items-center justify-center mb-5 mx-auto border border-[var(--accent-border)]">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2">
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0110 0v4" />
          </svg>
        </div>

        <h2 className="text-xl font-bold text-center mb-2" style={{ color: 'var(--text-primary)' }}>
          Your API Key
        </h2>
        <p className="text-sm text-center mb-6" style={{ color: 'var(--text-secondary)' }}>
          Save this key now. You <strong className="text-[var(--accent)]">cannot retrieve it again</strong>.
        </p>

        {/* Key display */}
        <div
          className="rounded-lg p-4 mb-4 font-mono text-sm break-all"
          style={{
            background: 'var(--bg-base)',
            border: '1px solid var(--border-default)',
            color: 'var(--accent)',
          }}
        >
          {apiKey}
        </div>

        {/* Copy button */}
        <div className="flex justify-center mb-6">
          <CopyButton text={apiKey} label="Copy API Key" />
        </div>

        {/* Setup snippet */}
        <div className="mb-6">
          <p className="text-xs font-mono mb-2" style={{ color: 'var(--text-muted)' }}>
            Quick setup:
          </p>
          <div
            className="rounded-lg p-3 font-mono text-xs overflow-x-auto"
            style={{
              background: 'var(--bg-base)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            {`app.use(createEIPMiddleware({ apiKey: '${apiKey.substring(0, 20)}...' }))`}
          </div>
        </div>

        {/* Warning callout */}
        <div className="callout callout-warning mb-6">
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            ⚠️ When you close this modal, the key will never be shown again.
            If you lose it, use "Regenerate API Key" in Settings to get a new one.
          </p>
        </div>

        {/* Close button */}
        <button onClick={onClose} className="btn btn-primary w-full">
          I've saved my key
        </button>
      </div>
    </div>
  )
}
