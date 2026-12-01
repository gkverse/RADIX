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

  const [metricsSeries, setMetricsSeries] = useState<any[]>([
    { timestamp: new Date(Date.now() - 300000).toISOString(), errorRate: 1.2, responseTime: 118, cpu: 26, dbLatency: 45 },
    { timestamp: new Date(Date.now() - 240000).toISOString(), errorRate: 1.4, responseTime: 124, cpu: 28, dbLatency: 48 },
    { timestamp: new Date(Date.now() - 180000).toISOString(), errorRate: 1.5, responseTime: 132, cpu: 31, dbLatency: 52 },
    { timestamp: new Date(Date.now() - 120000).toISOString(), errorRate: 11.8, responseTime: 440, cpu: 58, dbLatency: 310 },
    { timestamp: new Date(Date.now() - 60000).toISOString(), errorRate: 35.2, responseTime: 912, cpu: 78, dbLatency: 670 },
    { timestamp: new Date().toISOString(), errorRate: 30.8, responseTime: 860, cpu: 74, dbLatency: 615 },
  ])

  useEffect(() => {
    metricsAPI
      .latest()
      .then((res) => {
        const recent = res.data?.recent || []
        if (Array.isArray(recent) && recent.length > 0) {
          setMetricsSeries(
            recent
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
          )
        }
      })
      .catch(() => {})
  }, [])

  useRealtimeUpdates(selectedProject?.id, {
    onMetricsUpdate: (m) => {
      setMetricsSeries((prev) => [
        ...prev.slice(-11),
        {
          timestamp: new Date().toISOString(),
          errorRate: Number(m.errorRate ?? 0),
          responseTime: Number(m.responseTime ?? 0),
          cpu: Number(m.cpu ?? 0),
          dbLatency: Number(m.dbLatency ?? 0),
          serviceName: m.serviceName,
        },
      ])
    },
  })

  const services: ServiceMetricSummary[] = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return SAMPLE_SERVICES
    return SAMPLE_SERVICES.filter((s) => s.name.toLowerCase().includes(q))
  }, [searchQuery])

  const openCount = incidents.filter((i) => i.status !== 'resolved').length

  return (
    <DashboardLayout
      projectName={selectedProject?.name}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      openIncidentsCount={openCount}
    >
      <div className="flex flex-col gap-6 fade-in-up">
        <div>
          <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Services & Topology
          </h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Real-time service health, telemetry trends, and interactive dependency topology
          </p>
        </div>

        {/* Service Cards */}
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

        {/* Metrics & Topology Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <div className="card-static" style={{ padding: '22px 24px' }}>
            <h3 className="text-[15px] font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              Metrics Overview
            </h3>
            <MetricsChart data={metricsSeries} />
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
