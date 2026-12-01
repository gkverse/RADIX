import { CopyButton } from './CopyButton'

interface ApiKeyModalProps {
  apiKey: string
  onClose: () => void
}

export function ApiKeyModal({ apiKey, onClose }: ApiKeyModalProps) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />

      <div
        className="relative w-full max-w-lg card-static p-8 fade-in-up"
        style={{ background: '#161b26', border: '1px solid rgba(255, 122, 26, 0.35)' }}
      >
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5 mx-auto"
          style={{ background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)' }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2">
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0110 0v4" />
          </svg>
        </div>

        <h2 className="text-xl font-bold text-center mb-2" style={{ color: 'var(--text-primary)' }}>
          Your API Key
        </h2>
        <p className="text-sm text-center mb-5" style={{ color: 'var(--text-secondary)' }}>
          Save this key now. You <strong style={{ color: 'var(--accent)' }}>cannot retrieve it again</strong>.
        </p>

        <div
          className="rounded-xl p-4 mb-4 font-mono text-sm break-all"
          style={{
            background: '#0e121a',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            color: 'var(--accent)',
          }}
        >
          {apiKey}
        </div>

        <div className="flex justify-center mb-6">
          <CopyButton text={apiKey} label="Copy API Key" />
        </div>

        <div className="callout callout-warning mb-6">
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            When you close this modal, the key will never be shown again. Use &ldquo;Regenerate API Key&rdquo; in
            Settings if you lose it.
          </p>
        </div>

        <button onClick={onClose} className="btn btn-primary w-full">
          I&apos;ve saved my key
        </button>
      </div>
    </div>
  )
}
