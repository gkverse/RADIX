import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProjects } from '../hooks/useProjects'
import { useIncidents } from '../hooks/useIncidents'
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates'
import { DashboardLayout } from '../components/DashboardLayout'
import { ServiceHealthCard } from '../components/ServiceHealthCard'
import { IncidentFeedItem } from '../components/IncidentFeedItem'
import { MetricsChart } from '../components/MetricsChart'
import { ServiceTopology } from '../components/ServiceTopology'
import { LoadingSkeleton } from '../components/LoadingSkeleton'

export function Dashboard() {
  const { projects } = useProjects()
  const { incidents, loading: incidentsLoading, setIncidents } = useIncidents()
  const navigate = useNavigate()
  const [metricsData, setMetricsData] = useState<any[]>([
    { timestamp: new Date(Date.now() - 60000).toISOString(), errorRate: 0.5, responseTime: 120, cpu: 25, dbLatency: 45 },
    { timestamp: new Date(Date.now() - 50000).toISOString(), errorRate: 0.6, responseTime: 125, cpu: 26, dbLatency: 47 },
    { timestamp: new Date(Date.now() - 40000).toISOString(), errorRate: 0.7, responseTime: 130, cpu: 27, dbLatency: 50 },
    { timestamp: new Date(Date.now() - 30000).toISOString(), errorRate: 0.8, responseTime: 135, cpu: 28, dbLatency: 52 },
    { timestamp: new Date(Date.now() - 20000).toISOString(), errorRate: 0.9, responseTime: 140, cpu: 29, dbLatency: 55 },
    { timestamp: new Date().toISOString(), errorRate: 1.0, responseTime: 145, cpu: 30, dbLatency: 57 },
  ])

  const selectedProject = projects[0]

  useRealtimeUpdates(selectedProject?.id, {
    onIncidentNew: (incident) => {
      setIncidents([incident, ...incidents])
    },
    onMetricsUpdate: (metrics) => {
      setMetricsData([...metricsData.slice(-5), {
        timestamp: new Date().toISOString(),
        errorRate: metrics.errorRate,
        responseTime: metrics.responseTime,
        cpu: metrics.cpu,
        dbLatency: metrics.dbLatency,
      }])
    },
  })

  const services = [
    { name: 'API Gateway', errorRate: 0.5, responseTime: 120, cpu: 25, dbLatency: 40 },
    { name: 'Payment Service', errorRate: 1.2, responseTime: 180, cpu: 35, dbLatency: 65 },
    { name: 'User Service', errorRate: 0.1, responseTime: 45, cpu: 15, dbLatency: 12 },
    { name: 'Notification Service', errorRate: 0.3, responseTime: 90, cpu: 20, dbLatency: 28 },
  ]

  return (
    <DashboardLayout projectName={selectedProject?.name || 'Loading...'}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
        {/* Page Header */}
        <div className="fade-in-up">
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
            Dashboard
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
            Monitor service health and active incidents in real-time
          </p>
        </div>

        {/* Service Health Cards */}
        <section className="fade-in-up">
          <p className="section-label">Service Health</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
            {services.map((service) => (
              <ServiceHealthCard
                key={service.name}
                serviceName={service.name}
                errorRate={service.errorRate}
                responseTime={service.responseTime}
                cpu={service.cpu}
                lastUpdated="now"
              />
            ))}
          </div>
        </section>

        {/* Metrics Chart */}
        <section className="fade-in-up">
          <p className="section-label">Metrics Overview</p>
          <div className="card-static" style={{ padding: '20px' }}>
            <MetricsChart data={metricsData} />
          </div>
        </section>

        {/* 3D Topology */}
        <section className="fade-in-up">
          <p className="section-label">Service Topology</p>
          <div className="card-static" style={{ height: '340px', padding: 0, overflow: 'hidden' }}>
            <ServiceTopology services={services} />
          </div>
        </section>

        {/* Incident Feed */}
        <section className="fade-in-up">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <p className="section-label" style={{ marginBottom: 0 }}>Live Incident Feed</p>
            <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
              {incidents.length} incident{incidents.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {incidentsLoading ? (
              <LoadingSkeleton type="incident" count={3} />
            ) : incidents.length > 0 ? (
              incidents.map((incident, index) => (
                <div
                  key={incident.id}
                  className={index === 0 ? 'incident-new' : 'fade-in'}
                >
                  <IncidentFeedItem
                    serviceName={incident.serviceName}
                    aiSummary={incident.aiSummary}
                    confidence={incident.confidence}
                    status={incident.status}
                    createdAt={incident.createdAt}
                    onClick={() => navigate(`/incidents/${incident.id}`)}
                  />
                </div>
              ))
            ) : (
              <div
                className="card-static"
                style={{ textAlign: 'center', padding: '48px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(34, 197, 94, 0.1)',
                    border: '1px solid rgba(34, 197, 94, 0.2)',
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <p style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>All clear</p>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No incidents detected — your services are healthy</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </DashboardLayout>
  )
}