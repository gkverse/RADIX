import { ConfidenceBadge } from './ConfidenceBadge'
import { StatusBadge } from './StatusBadge'

interface IncidentFeedItemProps {
  serviceName: string
  aiSummary?: string
  confidence: 'high' | 'medium' | 'low' | 'none'
  status: 'open' | 'investigating' | 'resolved'
  createdAt: string
  onClick: () => void
}

function timeAgo(dateStr: string): string {
  const now = Date.now()
  const date = new Date(dateStr).getTime()
  const diff = Math.floor((now - date) / 1000)

  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export function IncidentFeedItem({ serviceName, aiSummary, confidence, status, createdAt, onClick }: IncidentFeedItemProps) {
  return (
    <div
      onClick={onClick}
      className="card p-4 cursor-pointer group"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5 mb-1.5">
            <div
              className={`status-dot ${status === 'open' ? 'down' : status === 'investigating' ? 'degraded' : 'healthy'}`}
              style={{ width: '7px', height: '7px' }}
            />
            <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              {serviceName}
            </h3>
          </div>

          {aiSummary && (
            <p
              className="text-xs leading-relaxed mb-2"
              style={{
                color: 'var(--text-secondary)',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical' as any,
                overflow: 'hidden',
              }}
            >
              {aiSummary}
            </p>
          )}

          <div className="flex items-center gap-2">
            <ConfidenceBadge confidence={confidence} />
            <StatusBadge status={status} />
          </div>
        </div>

        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          <span className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
            {timeAgo(createdAt)}
          </span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="opacity-0 group-hover:opacity-50 transition-opacity"
            style={{ color: 'var(--text-muted)' }}
          >
            <path d="M9 18l6-6-6-6" />
          </svg>
        </div>
      </div>
    </div>
  )
}