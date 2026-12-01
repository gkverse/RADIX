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
  const diff = Math.max(0, Math.floor((now - date) / 1000))

  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export function IncidentFeedItem({
  serviceName,
  aiSummary,
  confidence,
  status,
  createdAt,
  onClick,
}: IncidentFeedItemProps) {
  return (
    <div
      onClick={onClick}
      className="card cursor-pointer group"
      style={{ padding: '18px 22px' }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5 mb-2">
            <div
              className={`status-dot ${status === 'open' ? 'down' : status === 'investigating' ? 'degraded' : 'healthy'}`}
              style={{ width: '8px', height: '8px' }}
            />
            <h3 className="text-[15px] font-bold" style={{ color: 'var(--text-primary)' }}>
              {serviceName}
            </h3>
            <StatusBadge status={status} />
            <ConfidenceBadge confidence={confidence} />
          </div>

          {aiSummary && (
            <p
              className="text-sm leading-relaxed"
              style={{
                color: 'var(--text-secondary)',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {aiSummary}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 pt-0.5">
          <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
            {timeAgo(createdAt)}
          </span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="opacity-40 group-hover:opacity-100 transition-opacity"
            style={{ color: 'var(--accent)' }}
          >
            <path d="M9 18l6-6-6-6" />
          </svg>
        </div>
      </div>
    </div>
  )
}
