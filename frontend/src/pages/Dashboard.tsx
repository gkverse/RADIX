import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProjects } from '../hooks/useProjects'
import { useIncidents, type Incident } from '../hooks/useIncidents'
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates'
import { metricsAPI } from '../lib/api'
import { SAMPLE_INCIDENTS, SAMPLE_SERVICES, type ServiceMetricSummary } from '../lib/sampleData'
import { DashboardLayout } from '../components/DashboardLayout'
import { ArcGauge } from '../components/ArcGauge'
import { CorrelationFlowCard } from '../components/CorrelationFlowCard'
import { ServiceHealthCard } from '../components/ServiceHealthCard'
import { ErrorRateBars } from '../components/ErrorRateBars'
import { IncidentFeedItem } from '../components/IncidentFeedItem'
import { LoadingSkeleton } from '../components/LoadingSkeleton'

export function Dashboard() {
  const { projects } = useProjects()
  const selectedProject = projects[0]
  const { incidents: liveIncidents, loading: incidentsLoading, setIncidents } = useIncidents(selectedProject?.id)
  const navigate = useNavigate()

  const [searchQuery, setSearchQuery] = useState('')
  const [liveMetrics, setLiveMetrics] = useState<any[]>([])
  const [selectedServiceName, setSelectedServiceName] = useState<string>('ecommerce-api')

  // Fetch initial real metrics if available
  useEffect(() => {
    metricsAPI
      .latest()
      .then((res) => {
        const recent = res.data?.recent || []
        if (Array.isArray(recent) && recent.length > 0) {
          setLiveMetrics(recent)
        }
      })
      .catch(() => {
        // Offline or unauthenticated fallback uses preview telemetry
      })
  }, [])

  // Subscribe to real-time updates
  useRealtimeUpdates(selectedProject?.id, {
    onIncidentNew: (incident) => {
      setIncidents((prev) => [incident, ...prev])
    },
    onMetricsUpdate: (metric) => {
      setLiveMetrics((prev) => [metric, ...prev].slice(0, 60))
    },
  })

  // Determine whether we have real incidents / metrics or show design preview data
  const usingPreviewIncidents = !incidentsLoading && liveIncidents.length === 0
  const incidents: Incident[] = usingPreviewIncidents ? SAMPLE_INCIDENTS : liveIncidents

  // Build service summaries from live metrics if present, else SAMPLE_SERVICES
  const services: ServiceMetricSummary[] = useMemo(() => {
    if (liveMetrics.length === 0) {
      return SAMPLE_SERVICES
    }

    const grouped = new Map<string, any[]>()
    for (const m of liveMetrics) {
      const name = m.serviceName || 'default'
      if (!grouped.has(name)) grouped.set(name, [])
      grouped.get(name)!.push(m)
    }

    const built: ServiceMetricSummary[] = []
    grouped.forEach((rows, name) => {
      const latest = rows[0]
      const err = Number(latest.errorRate ?? 0)
      const resp = Number(latest.responseTime ?? 120)
      const db = Number(latest.dbLatency ?? 45)
      const cpu = Number(latest.cpu ?? 30)
      const status: 'healthy' | 'degraded' | 'down' =
        err > 20 ? 'down' : err > 5 ? 'degraded' : 'healthy'
      const readings = rows
        .slice(0, 12)
        .reverse()
        .map((r) => Number(r.errorRate ?? 0))
      while (readings.length < 12) readings.unshift(readings[0] ?? 0.5)

      built.push({
        name,
        status,
        errorRate: err,
        responseTime: resp,
        dbLatency: db,
        dbBaseline: 45,
        errorThreshold: 4.0,
        cpu,
        readings,
      })
    })

    return built.slice(0, 4)
  }, [liveMetrics])

  // Filter by search query
  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return services
    const matches = services.filter((s) => s.name.toLowerCase().includes(q))
    return matches.length > 0 ? matches : services
  }, [services, searchQuery])

  const filteredIncidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return incidents
    return incidents.filter(
      (inc) =>
        inc.serviceName?.toLowerCase().includes(q) ||
        inc.title?.toLowerCase().includes(q) ||
        inc.aiSummary?.toLowerCase().includes(q) ||
        JSON.stringify(inc.evidence || {}).toLowerCase().includes(q)
    )
  }, [incidents, searchQuery])

  const activeService =
    services.find((s) => s.name === selectedServiceName) || services[0] || SAMPLE_SERVICES[0]

  const featuredIncident =
    filteredIncidents.find((i) => i.status === 'open') ||
    filteredIncidents[0] ||
    SAMPLE_INCIDENTS[0]

  const downCount = services.filter((s) => s.status === 'down').length
  const healthyCount = services.filter((s) => s.status === 'healthy').length
  const openIncidents = incidents.filter((i) => i.status !== 'resolved')

  const dbMultiplier = activeService.dbBaseline > 0
    ? (activeService.dbLatency / activeService.dbBaseline).toFixed(1)
    : '1.0'

  const errorGaugePct = Math.min(100, Math.max(6, (activeService.errorRate / 50) * 100))
  const dbGaugePct = Math.min(100, Math.max(8, (activeService.dbLatency / 1000) * 100))

  const notifications = openIncidents.map((inc) => ({
    id: inc.id,
    serviceName: inc.serviceName,
    status: inc.status,
    time: new Date(inc.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
  }))

  return (
    <DashboardLayout
      projectName={selectedProject?.name}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      openIncidentsCount={openIncidents.length}
      recentNotifications={notifications}
    >
      <div className="flex flex-col gap-6 fade-in-up">
        {/* Main Bento Grid matching RADIX desktop layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] xl:grid-cols-[348px_1fr] gap-5 items-stretch">
          {/* LEFT COLUMN: System Status + Error Rate Gauge + DB Latency Gauge */}
          <div className="flex flex-col gap-5">
            {/* System Status Card */}
            <div className="card-static" style={{ padding: '22px 24px' }}>
              <div className="flex items-center justify-between gap-2 mb-6">
                <h2 className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  System status
                </h2>
                <span
                  className="px-3 py-1 rounded-full text-xs font-semibold"
                  style={{
                    background: downCount > 0 ? 'rgba(242, 109, 109, 0.14)' : 'rgba(34, 197, 94, 0.14)',
                    color: downCount > 0 ? '#f88383' : '#4ade80',
                  }}
                >
                  {downCount > 0
                    ? `${downCount} service${downCount > 1 ? 's' : ''} down`
                    : 'All operational'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-3xl font-extrabold tracking-tight" style={{ color: '#f8fafc' }}>
                    {services.length}
                  </p>
                  <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
                    Services
                  </p>
                </div>
                <div>
                  <p className="text-3xl font-extrabold tracking-tight" style={{ color: '#22c55e' }}>
                    {healthyCount}
                  </p>
                  <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
                    Healthy
                  </p>
                </div>
                <div>
                  <p className="text-3xl font-extrabold tracking-tight" style={{ color: 'var(--accent)' }}>
                    {openIncidents.length}
                  </p>
                  <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
                    Open incident
                  </p>
                </div>
              </div>
            </div>

            {/* Error Rate Arc Gauge */}
            <ArcGauge
              title="Error rate"
              serviceName={activeService.name}
              valueDisplay={`${activeService.errorRate.toFixed(1)}%`}
              percentage={errorGaugePct}
              color={
                activeService.status === 'down'
                  ? '#f26d6d'
                  : activeService.status === 'degraded'
                  ? '#eab308'
                  : '#22c55e'
              }
              badgeText={
                activeService.status === 'down'
                  ? 'Down'
                  : activeService.status === 'degraded'
                  ? 'Degraded'
                  : 'Healthy'
              }
              badgeBg={
                activeService.status === 'down'
                  ? 'rgba(242, 109, 109, 0.16)'
                  : activeService.status === 'degraded'
                  ? 'rgba(234, 179, 8, 0.16)'
                  : 'rgba(34, 197, 94, 0.16)'
              }
              badgeColor={
                activeService.status === 'down'
                  ? '#f88383'
                  : activeService.status === 'degraded'
                  ? '#facc15'
                  : '#4ade80'
              }
              subtitle={`Threshold ${activeService.errorThreshold.toFixed(1)}% (mean + 2σ)`}
            />

            {/* DB Latency Arc Gauge */}
            <ArcGauge
              title="DB latency"
              serviceName={activeService.name}
              valueDisplay={`${Math.round(activeService.dbLatency)}ms`}
              percentage={dbGaugePct}
              color="#ff8524"
              badgeText={`${dbMultiplier}× baseline`}
              badgeBg="rgba(255, 133, 36, 0.16)"
              badgeColor="#ff9f4d"
              subtitle={`Baseline ${activeService.dbBaseline} ms`}
            />
          </div>

          {/* RIGHT COLUMN: Live Incident Flow Card + (2x2 Service Cards + 12-reading Bar Chart) */}
          <div className="flex flex-col gap-5">
            {incidentsLoading ? (
              <div className="card-static p-6">
                <LoadingSkeleton type="incident" count={1} />
              </div>
            ) : (
              <CorrelationFlowCard incident={featuredIncident} />
            )}

            <div className="grid grid-cols-1 md:grid-cols-[1fr_1.1fr] gap-5 flex-1">
              {/* 2x2 Service Status Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredServices.slice(0, 4).map((svc) => (
                  <ServiceHealthCard
                    key={svc.name}
                    serviceName={svc.name}
                    errorRate={svc.errorRate}
                    responseTime={svc.responseTime}
                    status={svc.status}
                    selected={activeService.name === svc.name}
                    onClick={() => setSelectedServiceName(svc.name)}
                    compact
                  />
                ))}
              </div>

              {/* Error Rate Last 12 Readings */}
              <ErrorRateBars
                readings={activeService.readings}
                serviceName={activeService.name}
                threshold={activeService.errorThreshold}
              />
            </div>
          </div>
        </div>

        {/* Footer Caption */}
        <p className="text-center text-xs py-1" style={{ color: 'var(--text-muted)' }}>
          {usingPreviewIncidents
            ? 'Sample data for design preview · Rule-based correlation, not ML'
            : 'Live project telemetry · Rule-based correlation, not ML'}
        </p>

        {/* Below-the-fold Recent Incidents Feed for quick triage */}
        <section className="pt-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              Recent Incidents ({filteredIncidents.length})
            </h2>
            <button
              type="button"
              onClick={() => navigate('/incidents')}
              className="text-xs font-semibold cursor-pointer bg-transparent border-0"
              style={{ color: 'var(--accent)' }}
            >
              View all incidents →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredIncidents.slice(0, 4).map((incident) => (
              <IncidentFeedItem
                key={incident.id}
                serviceName={incident.serviceName}
                aiSummary={incident.aiSummary || incident.title}
                confidence={incident.confidence}
                status={incident.status}
                createdAt={incident.createdAt}
                onClick={() => navigate(`/incidents/${incident.id}`)}
              />
            ))}
          </div>
        </section>
      </div>
    </DashboardLayout>
  )
}
