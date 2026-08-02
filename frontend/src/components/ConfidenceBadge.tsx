interface ConfidenceBadgeProps {
  confidence: 'high' | 'medium' | 'low' | 'none'
  score?: number
  total?: number
  size?: 'sm' | 'md' | 'lg'
}

export function ConfidenceBadge({ confidence, score, total, size = 'sm' }: ConfidenceBadgeProps) {
  const config = {
    high: { label: 'HIGH', className: 'badge-high' },
    medium: { label: 'MEDIUM', className: 'badge-medium' },
    low: { label: 'LOW', className: 'badge-low' },
    none: { label: 'NONE', className: 'badge-none' },
  }

  const { label, className } = config[confidence]

  if (size === 'lg') {
    return (
      <div className={`card-static p-6 text-center ${confidence === 'high' ? 'animate-glow' : ''}`}>
        <div className={`badge ${className} text-base px-5 py-2 mb-3 inline-flex`}>
          {label}
        </div>
        {score !== undefined && total !== undefined && (
          <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>
            {score} of {total} signals matched
          </p>
        )}
      </div>
    )
  }

  return (
    <span className={`badge ${className} ${size === 'md' ? 'text-xs px-3 py-1' : ''}`}>
      {label}
      {score !== undefined && total !== undefined && (
        <span className="opacity-70 ml-1">({score}/{total})</span>
      )}
    </span>
  )
}
