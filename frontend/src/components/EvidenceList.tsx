interface Evidence {
  recentDeploy?: {
    commitId?: string
    commitSha?: string
    deployedBy?: string
    filesChanged?: string[]
    minutesAgo?: number
    timestamp?: string
  } | null
  metricAnomaly?: {
    metric?: string
    baseline?: number
    current?: number
    stddev?: number
    timestamp?: string
  } | null
  matchedLog?: string | null
}

interface EvidenceListProps {
  evidence: Evidence
  confidence: 'high' | 'medium' | 'low' | 'none'
  incidentCreatedAt?: string
}

function formatTime(dateStr?: string, offsetMinutes = 0): string {
  try {
    const base = dateStr ? new Date(dateStr).getTime() : Date.now()
    const d = new Date(base - offsetMinutes * 60 * 1000)
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  } catch {
    return ''
  }
}

export function EvidenceList({ evidence, confidence, incidentCreatedAt }: EvidenceListProps) {
  const items: { dotColor: string; title: string; detail: string; time: string }[] = []

  if (evidence.recentDeploy) {
    const d = evidence.recentDeploy
    const files = d.filesChanged?.slice(0, 3).join(', ') || ''
    const sha = d.commitSha?.substring(0, 6) || d.commitId?.substring(0, 6) || 'abc123'
    items.push({
      dotColor: '#ff8524',
      title: `Deployment ${d.minutesAgo ? `${d.minutesAgo} min earlier` : 'detected'}`,
      detail: `commit ${sha} by ${d.deployedBy || 'engineer'}${files ? ` · ${files}` : ''}`,
      time: d.timestamp ? formatTime(d.timestamp) : formatTime(incidentCreatedAt, d.minutesAgo || 3),
    })
  }

  if (evidence.metricAnomaly) {
    const m = evidence.metricAnomaly
    const multiplier = m.baseline && m.current ? (m.current / m.baseline).toFixed(1) : null
    const unit = (m.metric || '').toLowerCase().includes('error') ? '%' : ' ms'
    items.push({
      dotColor: '#f26d6d',
      title: `${m.metric || 'DB latency'} spike`,
      detail:
        m.baseline !== undefined && m.current !== undefined
          ? `${Math.round(m.baseline)}${unit} → ${Math.round(m.current)}${unit}${multiplier ? ` · ${multiplier}× baseline` : ''}`
          : 'Anomalous reading detected',
      time: m.timestamp ? formatTime(m.timestamp) : formatTime(incidentCreatedAt, 1),
    })
  }

  if (evidence.matchedLog) {
    items.push({
      dotColor: '#eab308',
      title: 'Log match',
      detail: evidence.matchedLog,
      time: formatTime(incidentCreatedAt, 1),
    })
  }

  return (
    <div className="card-static" style={{ padding: '22px 26px' }}>
      <h2 className="text-[15px] font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
        Evidence
      </h2>

      {items.length === 0 && confidence === 'none' ? (
        <div className="py-4">
          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            No correlated signals found
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            Metric spike detected, but no deployment or matching error log was found in the correlation window.
          </p>
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm py-3" style={{ color: 'var(--text-muted)' }}>
          No evidence items recorded for this incident.
        </p>
      ) : (
        <div className="divide-y divide-white/[0.06]">
          {items.map((item, idx) => (
            <div key={idx} className="flex items-start justify-between gap-4 py-4 first:pt-1 last:pb-1">
              <div className="flex items-start gap-3.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 mt-1.5"
                  style={{ backgroundColor: item.dotColor }}
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {item.title}
                  </p>
                  <p className="text-xs sm:text-[13px] mt-0.5 break-words" style={{ color: 'var(--text-muted)' }}>
                    {item.detail}
                  </p>
                </div>
              </div>
              {item.time && (
                <span className="text-xs font-mono shrink-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {item.time}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
