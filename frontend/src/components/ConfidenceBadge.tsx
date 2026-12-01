interface ConfidenceBadgeProps {
  confidence: 'high' | 'medium' | 'low' | 'none'
  score?: number
  total?: number
  matchedRule?: string
  size?: 'sm' | 'md' | 'lg'
}

export function ConfidenceBadge({ confidence, score, total = 3, matchedRule, size = 'sm' }: ConfidenceBadgeProps) {
  const config = {
    high: { label: 'HIGH', className: 'badge-high', color: '#22c55e' },
    medium: { label: 'MEDIUM', className: 'badge-medium', color: '#eab308' },
    low: { label: 'LOW', className: 'badge-low', color: '#ff7a1a' },
    none: { label: 'NONE', className: 'badge-none', color: '#94a3b8' },
  }

  const { label, className, color } = config[confidence] || config.none

  if (size === 'lg') {
    const resolvedScore =
      score !== undefined ? score : confidence === 'high' ? 3 : confidence === 'medium' ? 2 : confidence === 'low' ? 1 : 0
    const ruleLabel =
      matchedRule ||
      (confidence === 'high' ? 'deploy_error_log' : confidence === 'medium' ? 'deploy_error' : 'rule_correlation')

    return (
      <div className="card-static text-center" style={{ padding: '26px 24px' }}>
        <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
          Confidence
        </p>
        <p
          className="font-extrabold tracking-wide mt-2"
          style={{ fontSize: '34px', lineHeight: 1.1, color }}
        >
          {label}
        </p>
        <p className="text-sm font-semibold mt-3" style={{ color: 'var(--text-primary)' }}>
          {resolvedScore} of {total} signals matched
        </p>
        <p className="text-xs font-mono mt-1.5" style={{ color: 'var(--text-muted)' }}>
          Rule: {ruleLabel}
        </p>
      </div>
    )
  }

  return (
    <span className={`badge ${className} ${size === 'md' ? 'text-xs px-3 py-1' : ''}`}>
      {label}
      {score !== undefined && (
        <span className="opacity-75 ml-1">({score}/{total})</span>
      )}
    </span>
  )
}
