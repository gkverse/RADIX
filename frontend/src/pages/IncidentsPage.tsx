import { useState, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useProjects } from '../hooks/useProjects'
import { useIncidents, type Incident } from '../hooks/useIncidents'
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates'
import { SAMPLE_INCIDENTS } from '../lib/sampleData'
import { DashboardLayout } from '../components/DashboardLayout'
import { IncidentFeedItem } from '../components/IncidentFeedItem'
import { LoadingSkeleton } from '../components/LoadingSkeleton'

export function IncidentsPage() {
  const [searchParams] = useSearchParams()
  const { projects } = useProjects()
  const selectedProject = projects[0]
  const { incidents: liveIncidents, loading, setIncidents } = useIncidents(selectedProject?.id)
  const navigate = useNavigate()

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || searchParams.get('service') || '')
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'investigating' | 'resolved'>('all')
  const [confidenceFilter, setConfidenceFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all')

  useRealtimeUpdates(selectedProject?.id, {
    onIncidentNew: (incident) => {
      setIncidents((prev) => [incident, ...prev])
    },
  })

  const usingPreview = !loading && liveIncidents.length === 0
  const incidents: Incident[] = usingPreview ? SAMPLE_INCIDENTS : liveIncidents

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return incidents.filter((inc) => {
      if (statusFilter !== 'all' && inc.status !== statusFilter) return false
      if (confidenceFilter !== 'all' && inc.confidence !== confidenceFilter) return false
      if (!q) return true
      return (
        inc.serviceName?.toLowerCase().includes(q) ||
        inc.title?.toLowerCase().includes(q) ||
        inc.aiSummary?.toLowerCase().includes(q)
      )
    })
  }, [incidents, statusFilter, confidenceFilter, searchQuery])

  const openCount = incidents.filter((i) => i.status !== 'resolved').length

  return (
    <DashboardLayout
      projectName={selectedProject?.name}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      openIncidentsCount={openCount}
    >
      <div className="flex flex-col gap-6 fade-in-up">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Incidents
            </h2>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              Correlated root-cause incidents across your services
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'open', 'investigating', 'resolved'] as const).map((status) => {
              const active = statusFilter === status
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold capitalize transition-all cursor-pointer"
                  style={{
                    background: active ? 'var(--accent)' : '#161b26',
                    color: active ? '#0b0e14' : 'var(--text-secondary)',
                    border: active ? '1px solid var(--accent)' : '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                >
                  {status}
                </button>
              )
            })}

            <select
              value={confidenceFilter}
              onChange={(e) => setConfidenceFilter(e.target.value as any)}
              className="px-3 py-2 rounded-xl text-xs font-semibold outline-none cursor-pointer"
              style={{
                background: '#161b26',
                color: 'var(--text-secondary)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <option value="all">All confidence</option>
              <option value="high">High confidence</option>
              <option value="medium">Medium confidence</option>
              <option value="low">Low confidence</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {loading ? (
            <LoadingSkeleton type="incident" count={4} />
          ) : filtered.length > 0 ? (
            filtered.map((incident, idx) => (
              <div key={incident.id} className={idx === 0 ? 'incident-new' : 'fade-in'}>
                <IncidentFeedItem
                  serviceName={incident.serviceName}
                  aiSummary={incident.aiSummary || incident.title}
                  confidence={incident.confidence}
                  status={incident.status}
                  createdAt={incident.createdAt}
                  onClick={() => navigate(`/incidents/${incident.id}`)}
                />
              </div>
            ))
          ) : (
            <div className="card-static p-12 text-center">
              <p className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                No matching incidents
              </p>
              <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                Try clearing your search or status filter.
              </p>
            </div>
          )}
        </div>

        {usingPreview && (
          <p className="text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            Sample data for design preview · Rule-based correlation, not ML
          </p>
        )}
      </div>
    </DashboardLayout>
  )
}
