interface PostmortemDisplayProps {
  postmortem: string
  generatedAt?: string
}

export function PostmortemDisplay({ postmortem, generatedAt }: PostmortemDisplayProps) {
  return (
    <div
      className="callout rounded-lg p-5"
      style={{
        background: 'rgba(20, 184, 166, 0.06)',
        borderLeftColor: '#14b8a6',
        borderLeftWidth: '3px',
      }}
    >
      <div className="flex items-center gap-2 mb-3">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#14b8a6" strokeWidth="2">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <polyline points="10 9 9 9 8 9" />
        </svg>
        <h3 className="text-sm font-semibold" style={{ color: '#5eead4' }}>
          Auto-Generated Postmortem
        </h3>
      </div>

      <div className="text-sm whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        {postmortem}
      </div>

      {generatedAt && (
        <p className="text-[10px] font-mono mt-3" style={{ color: 'var(--text-muted)' }}>
          Generated from incident evidence and team discussion • {new Date(generatedAt).toLocaleString()}
        </p>
      )}
    </div>
  )
}
