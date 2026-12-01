import { useNavigate } from 'react-router-dom'

interface SimilarIncident {
  id: string
  serviceName: string
  title?: string
  aiSummary?: string
  confidence: string
  status: string
  resolvedAt?: string
  durationMinutes?: number | null
}

interface SimilarIncidentsPanelProps {
  incidents: SimilarIncident[]
}

export function SimilarIncidentsPanel({ incidents }: SimilarIncidentsPanelProps) {
  const navigate = useNavigate()

  return (
    <div className="card-static" style={{ padding: '22px 24px' }}>
      <h3 className="text-[15px] font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
        Similar resolved incidents
      </h3>

      {!incidents || incidents.length === 0 ? (
        <p className="text-xs py-2" style={{ color: 'var(--text-muted)' }}>
          No similar resolved incidents found yet for this service.
        </p>
      ) : (
        <div className="divide-y divide-white/[0.06]">
          {incidents.map((inc) => (
            <button
              key={inc.id}
              type="button"
              onClick={() => navigate(`/incidents/${inc.id}`)}
              className="w-full text-left flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1 transition-colors hover:bg-white/[0.03] rounded-lg px-1 cursor-pointer bg-transparent border-0"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                  {inc.serviceName}
                </p>
                <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                  {inc.title || inc.aiSummary || 'Resolved incident'}
                </p>
              </div>
              <span className="text-xs font-mono shrink-0" style={{ color: 'var(--text-muted)' }}>
                {inc.durationMinutes !== undefined && inc.durationMinutes !== null
                  ? `${inc.durationMinutes} min`
                  : 'Resolved'}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
