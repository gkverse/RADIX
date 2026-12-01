interface PostmortemDisplayProps {
  postmortem: string
  generatedAt?: string
}

export function PostmortemDisplay({ postmortem, generatedAt }: PostmortemDisplayProps) {
  return (
    <div className="card-static" style={{ padding: '22px 26px', borderColor: 'rgba(24, 212, 167, 0.25)' }}>
      <div className="flex items-center gap-2.5 mb-3">
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#18d4a7' }} />
        <h3 className="text-[15px] font-semibold" style={{ color: '#5eead4' }}>
          Auto-Generated Postmortem
        </h3>
      </div>

      <div className="text-sm whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        {postmortem}
      </div>

      {generatedAt && (
        <p className="text-xs font-mono mt-3" style={{ color: 'var(--text-muted)' }}>
          Generated {new Date(generatedAt).toLocaleString()}
        </p>
      )}
    </div>
  )
}
