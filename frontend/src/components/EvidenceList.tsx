interface Evidence {
  recentDeploy?: {
    commitId?: string
    commitSha?: string
    deployedBy?: string
    filesChanged?: string[]
    minutesAgo?: number
  } | null
  metricAnomaly?: {
    metric?: string
    baseline?: number
    current?: number
    stddev?: number
  } | null
  matchedLog?: string | null
}

interface EvidenceListProps {
  evidence: Evidence
  confidence: 'high' | 'medium' | 'low' | 'none'
}

export function EvidenceList({ evidence, confidence }: EvidenceListProps) {
  const items: { icon: string; title: string; detail: string }[] = []

  if (evidence.recentDeploy) {
    const d = evidence.recentDeploy
    const files = d.filesChanged?.slice(0, 3).join(', ') || ''
    items.push({
      icon: '🚀',
      title: `Deployment ${d.minutesAgo ? `${d.minutesAgo} min ago` : 'recently'}`,
      detail: `Commit ${d.commitSha?.substring(0, 7) || d.commitId?.substring(0, 7) || '???'} by ${d.deployedBy || 'unknown'}${files ? ` (${files})` : ''}`,
    })
  }

  if (evidence.metricAnomaly) {
    const m = evidence.metricAnomaly
    const multiplier = m.baseline && m.current ? (m.current / m.baseline).toFixed(1) : null
    items.push({
      icon: '📈',
      title: `${m.metric || 'Metric'} spike`,
      detail: m.baseline !== undefined && m.current !== undefined
        ? `${m.baseline.toFixed(1)} → ${m.current.toFixed(1)}${multiplier ? ` (${multiplier}× baseline)` : ''}${m.stddev !== undefined ? `, stddev: ${m.stddev.toFixed(1)}` : ''}`
        : 'Anomalous value detected',
    })
  }

  if (evidence.matchedLog) {
    items.push({
      icon: '📋',
      title: 'Log match',
      detail: `"${evidence.matchedLog}"`,
    })
  }

  if (items.length === 0 && confidence === 'none') {
    return (
      <div className="card-static p-5">
        <div className="flex items-start gap-3">
          <span className="text-xl flex-shrink-0">⚠️</span>
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              No correlated signals found
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Metric spike detected but no deployment, DB change, or matching log found. Manual investigation required.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {items.map((item, index) => (
        <div
          key={index}
          className="card-static p-4 fade-in"
          style={{ animationDelay: `${index * 80}ms` }}
        >
          <div className="flex items-start gap-3">
            <span className="text-xl flex-shrink-0 mt-0.5">{item.icon}</span>
            <div className="min-w-0">
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {item.title}
              </p>
              <p className="text-xs mt-0.5 font-mono break-all" style={{ color: 'var(--text-secondary)' }}>
                {item.detail}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
