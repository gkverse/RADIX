import { useState, useEffect, useMemo } from 'react'
import { useProjects } from '../hooks/useProjects'
import { useIncidents } from '../hooks/useIncidents'
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates'
import { metricsAPI } from '../lib/api'
import { SAMPLE_SERVICES, type ServiceMetricSummary } from '../lib/sampleData'
import { DashboardLayout } from '../components/DashboardLayout'
import { ServiceHealthCard } from '../components/ServiceHealthCard'
import { MetricsChart } from '../components/MetricsChart'
import { ServiceTopology } from '../components/ServiceTopology'

export function ServicesPage() {
  const { projects } = useProjects()
  const selectedProject = projects[0]
  const { incidents } = useIncidents(selectedProject?.id)
  const [searchQuery, setSearchQuery] = useState('')
  const [previewMode, setPreviewMode] = useState(false)
  const [liveMetrics, setLiveMetrics] = useState<any[]>([])

  useEffect(() => {
    if (!selectedProject?.id) return
    metricsAPI
      .latest(selectedProject.id)
      .then((res) => {
        const recent = res.data?.recent || []
        if (Array.isArray(recent) && recent.length > 0) {
          setLiveMetrics(recent)
        }
      })
      .catch(() => {})
  }, [selectedProject?.id])

  useRealtimeUpdates(selectedProject?.id, {
    onMetricsUpdate: (m) => {
      setLiveMetrics((prev) => [m, ...prev].slice(0, 60))
    },
  })

  const services: ServiceMetricSummary[] = useMemo(() => {
    if (previewMode) {
      const q = searchQuery.trim().toLowerCase()
      return q ? SAMPLE_SERVICES.filter((s) => s.name.toLowerCase().includes(q)) : SAMPLE_SERVICES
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
      const resp = Number(latest.responseTime ?? 0)
      const db = Number(latest.dbLatency ?? 0)
      const cpu = Number(latest.cpu ?? 0)
      const status: 'healthy' | 'degraded' | 'down' =
        err > 20 ? 'down' : err > 5 ? 'degraded' : 'healthy'
      const readings = rows.slice(0, 12).reverse().map((r) => Number(r.errorRate ?? 0))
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

    const q = searchQuery.trim().toLowerCase()
    return q ? built.filter((s) => s.name.toLowerCase().includes(q)) : built
  }, [liveMetrics, previewMode, searchQuery])

  const metricsSeries = useMemo(() => {
    if (previewMode) {
      return [
        { timestamp: new Date(Date.now() - 300000).toISOString(), errorRate: 1.2, responseTime: 118, cpu: 26, dbLatency: 45 },
        { timestamp: new Date(Date.now() - 240000).toISOString(), errorRate: 1.4, responseTime: 124, cpu: 28, dbLatency: 48 },
        { timestamp: new Date(Date.now() - 180000).toISOString(), errorRate: 1.5, responseTime: 132, cpu: 31, dbLatency: 52 },
        { timestamp: new Date(Date.now() - 120000).toISOString(), errorRate: 11.8, responseTime: 440, cpu: 58, dbLatency: 310 },
        { timestamp: new Date(Date.now() - 60000).toISOString(), errorRate: 35.2, responseTime: 912, cpu: 78, dbLatency: 670 },
        { timestamp: new Date().toISOString(), errorRate: 30.8, responseTime: 860, cpu: 74, dbLatency: 615 },
      ]
    }
    return liveMetrics
      .slice(0, 12)
      .reverse()
      .map((m: any) => ({
        timestamp: m.recordedAt || m.timestamp || new Date().toISOString(),
        errorRate: Number(m.errorRate ?? 0),
        responseTime: Number(m.responseTime ?? 0),
        cpu: Number(m.cpu ?? 0),
        dbLatency: Number(m.dbLatency ?? 0),
        serviceName: m.serviceName,
      }))
  }, [liveMetrics, previewMode])

  const openCount = incidents.filter((i) => i.status !== 'resolved').length

  return (
    <DashboardLayout
      projectName={selectedProject?.name}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      openIncidentsCount={openCount}
    >
      <div className="flex flex-col gap-6 fade-in-up">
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
                Showing sample service metrics &amp; topology for design preview.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPreviewMode(false)}
              className="btn btn-secondary btn-sm"
            >
              Return to live data
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Services &amp; Topology
            </h2>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              Real-time service health, telemetry trends, and interactive dependency topology
            </p>
          </div>
          {!previewMode && services.length === 0 && (
            <button
              type="button"
              onClick={() => setPreviewMode(true)}
              className="btn btn-secondary btn-sm"
            >
              Show preview data
            </button>
          )}
        </div>

        {/* Service Cards */}
        {services.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {services.map((svc) => (
              <ServiceHealthCard
                key={svc.name}
                serviceName={svc.name}
                errorRate={svc.errorRate}
                responseTime={svc.responseTime}
                cpu={svc.cpu}
                status={svc.status}
                compact={false}
              />
            ))}
          </div>
        ) : (
          <div className="card-static p-8 text-center">
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              No live service metrics recorded yet
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Start sending metrics from <code className="font-mono">demo-app</code> to view live service cards, chart trends, and 3D topology.
            </p>
          </div>
        )}

        {/* Metrics & Topology Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <div className="card-static" style={{ padding: '22px 24px' }}>
            <h3 className="text-[15px] font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              Metrics Overview
            </h3>
            {metricsSeries.length > 0 ? (
              <MetricsChart data={metricsSeries} />
            ) : (
              <div className="h-[300px] flex items-center justify-center text-sm" style={{ color: 'var(--text-muted)' }}>
                Waiting for metric readings...
              </div>
            )}
          </div>

          <div className="card-static" style={{ padding: 0, height: '380px', overflow: 'hidden' }}>
            <div
              className="px-6 py-4 flex items-center justify-between"
              style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.06)' }}
            >
              <h3 className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                3D Service Topology
              </h3>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Click node to inspect incidents
              </span>
            </div>
            <div style={{ height: '322px' }}>
              <ServiceTopology services={services} />
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
