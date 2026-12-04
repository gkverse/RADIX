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

const EMPTY_SERVICE: ServiceMetricSummary = {
  name: 'No telemetry yet',
  status: 'healthy',
  errorRate: 0,
  responseTime: 0,
  dbLatency: 0,
  dbBaseline: 45,
  errorThreshold: 4.0,
  cpu: 0,
  readings: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
}

export function Dashboard() {
  const { projects } = useProjects()
  const selectedProject = projects[0]
  const { incidents: liveIncidents, loading: incidentsLoading, setIncidents } = useIncidents(selectedProject?.id)
  const navigate = useNavigate()

  const [searchQuery, setSearchQuery] = useState('')
  const [liveMetrics, setLiveMetrics] = useState<any[]>([])
  const [selectedServiceName, setSelectedServiceName] = useState<string>('')
  const [previewMode, setPreviewMode] = useState(false)

  // Fetch initial real metrics scoped to the active project (+ fallback poll every 10s)
  useEffect(() => {
    if (!selectedProject?.id) return
    let cancelled = false

    const fetchMetrics = () => {
      metricsAPI
        .latest(selectedProject.id)
        .then((res) => {
          if (cancelled) return
          const recent = res.data?.recent || []
          if (Array.isArray(recent)) {
            setLiveMetrics(recent)
          }
        })
        .catch(() => {
          // Ignore network errors
        })
    }

    fetchMetrics()
    const interval = setInterval(fetchMetrics, 10000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [selectedProject?.id])

  // Subscribe to real-time updates
  useRealtimeUpdates(selectedProject?.id, {
    onIncidentNew: (incident) => {
      setIncidents((prev) => [incident, ...prev])
    },
    onMetricsUpdate: (metric) => {
      setLiveMetrics((prev) => [metric, ...prev].slice(0, 60))
    },
  })

  const incidents: Incident[] = previewMode ? SAMPLE_INCIDENTS : liveIncidents

  // Build service summaries from live metrics (or SAMPLE_SERVICES only when previewMode is ON)
  const services: ServiceMetricSummary[] = useMemo(() => {
    if (previewMode) {
      return SAMPLE_SERVICES
    }
    if (liveMetrics.length === 0) {
      return []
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
      while (readings.length < 12) readings.unshift(readings[0] ?? 0)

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
  }, [liveMetrics, previewMode])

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
    services.find((s) => s.name === selectedServiceName) || services[0] || EMPTY_SERVICE

  const featuredIncident =
    filteredIncidents.find((i) => i.status === 'open') ||
    filteredIncidents[0] ||
    null

  const downCount = services.filter((s) => s.status === 'down').length
  const healthyCount = services.filter((s) => s.status === 'healthy').length
  const openIncidents = incidents.filter((i) => i.status !== 'resolved')

  const dbMultiplier = activeService.dbBaseline > 0
    ? (activeService.dbLatency / activeService.dbBaseline).toFixed(1)
    : '1.0'

  const errorGaugePct = activeService.errorRate > 0
    ? Math.min(100, Math.max(6, (activeService.errorRate / 50) * 100))
    : 0
  const dbGaugePct = activeService.dbLatency > 0
    ? Math.min(100, Math.max(8, (activeService.dbLatency / 1000) * 100))
    : 0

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
        {/* Explicit Preview Data Banner when Preview Mode is toggled ON */}
        {previewMode && (
          <div
            className="rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-3"
            style={{
              background: 'rgba(234, 179, 8, 0.1)',
              border: '1px solid rgba(234, 179, 8, 0.3)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider"
                style={{ background: '#eab308', color: '#1f1600' }}
              >
                Preview data
              </span>
              <span className="text-xs sm:text-sm" style={{ color: '#fef08a' }}>
                Showing sample telemetry &amp; incidents for design preview.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPreviewMode(false)}
              className="btn btn-secondary btn-sm"
            >
              {liveMetrics.length > 0
                ? `Return to live data (${liveMetrics.length} live)`
                : 'Return to live data'}
            </button>
          </div>
        )}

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
                    : services.length === 0
                    ? 'Awaiting telemetry'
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
                services.length === 0
                  ? 'Idle'
                  : activeService.status === 'down'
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
              badgeText={services.length === 0 ? 'Idle' : `${dbMultiplier}× baseline`}
              badgeBg="rgba(255, 133, 36, 0.16)"
              badgeColor="#ff9f4d"
              subtitle={`Baseline ${activeService.dbBaseline} ms`}
            />
          </div>

          {/* RIGHT COLUMN: Live Incident Flow Card + (2x2 Service Cards + 12-reading Bar Chart) */}
          <div className="flex flex-col gap-5">
            {incidentsLoading && !previewMode ? (
              <div className="card-static p-6">
                <LoadingSkeleton type="incident" count={1} />
              </div>
            ) : featuredIncident ? (
              <CorrelationFlowCard incident={featuredIncident} />
            ) : (
              <div
                className="card-static flex flex-col justify-between"
                style={{
                  padding: '28px',
                  borderColor: 'rgba(34, 197, 94, 0.24)',
                  background:
                    'linear-gradient(180deg, rgba(20, 40, 32, 0.55) 0%, rgba(20, 25, 35, 0.96) 65%)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider"
                      style={{ background: 'rgba(34, 197, 94, 0.16)', color: '#4ade80' }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#22c55e' }} />
                      ALL SYSTEMS HEALTHY
                    </span>
                    <h2 className="text-xl font-bold" style={{ color: '#f8fafc' }}>
                      {selectedProject?.name || 'Active Workspace'}
                    </h2>
                  </div>
                  <span
                    className="px-3 py-1 rounded-full text-xs font-semibold"
                    style={{ background: 'rgba(34, 197, 94, 0.16)', color: '#4ade80' }}
                  >
                    0 open incidents
                  </span>
                </div>

                <p className="text-[15px] leading-relaxed mb-5 max-w-3xl" style={{ color: '#cbd5e1' }}>
                  No incidents have been detected for this project. BullMQ and the deterministic correlation rules
                  are monitoring incoming metrics, deployments, and error logs in real time.
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/[0.06]">
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Rule-based correlation, not ML · Live project mode
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewMode(true)}
                    className="btn btn-secondary btn-sm"
                  >
                    Preview sample incident
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-[1fr_1.1fr] gap-5 flex-1">
              {/* 2x2 Service Status Grid */}
              {filteredServices.length > 0 ? (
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
              ) : (
                <div className="card-static flex flex-col items-center justify-center text-center p-6">
                  <p className="text-sm font-semibold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                    Waiting for live metrics
                  </p>
                  <p className="text-xs leading-relaxed max-w-xs mb-4" style={{ color: 'var(--text-muted)' }}>
                    Start <code className="font-mono">demo-app</code> or send metrics with your project API key to populate service health cards.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPreviewMode(true)}
                    className="btn btn-ghost btn-sm"
                    style={{ color: 'var(--accent)' }}
                  >
                    Preview sample data
                  </button>
                </div>
              )}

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
        <div className="flex items-center justify-center gap-3 text-xs py-1" style={{ color: 'var(--text-muted)' }}>
          <span>
            {previewMode
              ? 'Preview data · Sample telemetry (not live project data)'
              : 'Live project telemetry · Rule-based correlation, not ML'}
          </span>
          {!previewMode && (
            <button
              type="button"
              onClick={() => setPreviewMode(true)}
              className="underline cursor-pointer bg-transparent border-0 text-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              Show preview data
            </button>
          )}
        </div>

        {/* Below-the-fold Recent Incidents Feed */}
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
          {filteredIncidents.length > 0 ? (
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
          ) : (
            <div className="card-static p-8 text-center">
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                No incidents recorded yet
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                Trigger a spike via <code className="font-mono">demo-app</code> to watch correlated incidents appear here in real time.
              </p>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  )
}
