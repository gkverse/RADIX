import { Link } from 'react-router-dom'

interface SimilarIncident {
  id: string
  serviceName: string
  aiSummary?: string
  confidence: string
  status: string
  resolvedAt?: string
  durationMinutes?: number
}

interface SimilarIncidentsPanelProps {
  incidents: SimilarIncident[]
}

function timeAgo(dateStr: string): string {
  const now = Date.now()
  const date = new Date(dateStr).getTime()
  const diff = Math.floor((now - date) / 1000)

  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export function SimilarIncidentsPanel({ incidents }: SimilarIncidentsPanelProps) {
  if (!incidents || incidents.length === 0) return null

  return (
    <div
      className="callout rounded-lg p-5"
      style={{
        background: 'rgba(234, 179, 8, 0.04)',
        borderLeftColor: '#eab308',
        borderLeftWidth: '3px',
      }}
    >
      <div className="flex items-center gap-2 mb-4">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <h3 className="text-sm font-semibold" style={{ color: '#facc15' }}>
          {incidents.length} Similar Resolved Incident{incidents.length !== 1 ? 's' : ''}
        </h3>
      </div>

      <div className="space-y-3">
        {incidents.map((inc) => (
          <div
            key={inc.id}
            className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)] last:border-b-0 last:pb-0"
          >
            <div className="min-w-0 flex-1">
              <Link
                to={`/incidents/${inc.id}`}
                className="text-sm font-semibold hover:underline"
                style={{ color: 'var(--accent)' }}
              >
                {inc.serviceName}
              </Link>
              {inc.aiSummary && (
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {inc.aiSummary.substring(0, 100)}...
                </p>
              )}
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                {inc.resolvedAt ? `Resolved ${timeAgo(inc.resolvedAt)}` : 'Resolved'}
              </p>
              {inc.durationMinutes !== undefined && (
                <p className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                  {inc.durationMinutes} min
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}