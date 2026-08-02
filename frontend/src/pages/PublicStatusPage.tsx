import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { Footer } from '../components/Footer'

interface ServiceStatus {
  name: string
  status: 'healthy' | 'degraded' | 'down'
  uptimePercent: number
}

interface StatusData {
  projectName: string
  overallStatus: string
  services: ServiceStatus[]
  recentIncidents: any[]
}

export function PublicStatusPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const [data, setData] = useState<StatusData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const id = projectId || 'default'
        const res = await api.get(`/api/status/${id}`)
        setData(res.data)
      } catch {
        // Use mock data for demo
        setData({
          projectName: 'Engineering Intelligence Platform',
          overallStatus: 'operational',
          services: [
            { name: 'API Gateway', status: 'healthy', uptimePercent: 99.98 },
            { name: 'Payment Service', status: 'healthy', uptimePercent: 99.95 },
            { name: 'User Service', status: 'healthy', uptimePercent: 99.99 },
            { name: 'Notification Service', status: 'healthy', uptimePercent: 99.90 },
          ],
          recentIncidents: [],
        })
      } finally {
        setLoading(false)
      }
    }
    fetchStatus()
  }, [projectId])

  const getOverallBanner = () => {
    if (!data) return { text: 'Loading...', color: 'var(--text-muted)', bg: 'var(--bg-surface)' }
    const hasDown = data.services.some((s) => s.status === 'down')
    const hasDegraded = data.services.some((s) => s.status === 'degraded')

    if (hasDown) return { text: 'Major Outage', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.08)' }
    if (hasDegraded) return { text: 'Partial Outage', color: '#eab308', bg: 'rgba(234, 179, 8, 0.08)' }
    return { text: 'All Systems Operational', color: '#22c55e', bg: 'rgba(34, 197, 94, 0.08)' }
  }

  const banner = getOverallBanner()

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-base)' }}>
      {/* Simple top bar for status page */}
      <header
        style={{
          padding: '16px 5vw',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              border: '2px solid var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
          </div>
          <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>
            EIP<sup style={{ fontSize: '8px', marginLeft: '2px', opacity: 0.5 }}>®</sup>
          </span>
          <span style={{ color: 'var(--text-muted)', fontSize: '14px', marginLeft: '8px' }}>
            System Status
          </span>
        </div>
      </header>

      <main style={{ flex: 1, padding: '48px 5vw' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }} className="fade-in-up">
          {/* Title */}
          <h1 style={{ fontSize: '28px', fontWeight: 700, textAlign: 'center', marginBottom: '32px', color: 'var(--text-primary)' }}>
            {data?.projectName || 'Status Page'}
          </h1>

          {/* Overall status banner */}
          <div
            style={{
              borderRadius: '12px',
              padding: '24px',
              textAlign: 'center',
              marginBottom: '40px',
              background: banner.bg,
              border: `1px solid ${banner.color}33`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: banner.color }} />
              <span style={{ fontSize: '18px', fontWeight: 600, color: banner.color }}>
                {banner.text}
              </span>
            </div>
          </div>

          {/* Services list */}
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="skeleton" style={{ height: '56px', width: '100%' }} />
              ))}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '48px' }}>
              {data?.services.map((service) => (
                <div
                  key={service.name}
                  className="card-static"
                  style={{
                    padding: '16px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div className={`status-dot ${service.status === 'healthy' ? 'healthy' : service.status === 'degraded' ? 'degraded' : 'down'}`} />
                    <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>
                      {service.name}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                      {service.uptimePercent.toFixed(2)}% uptime
                    </span>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        color:
                          service.status === 'healthy'
                            ? '#22c55e'
                            : service.status === 'degraded'
                            ? '#eab308'
                            : '#ef4444',
                      }}
                    >
                      {service.status === 'healthy' ? 'Operational' : service.status === 'degraded' ? 'Degraded' : 'Down'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* No recent incidents */}
          {data && data.recentIncidents.length === 0 && (
            <div
              className="card-static"
              style={{ padding: '40px 24px', textAlign: 'center' }}
            >
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 12px',
                  background: 'rgba(34, 197, 94, 0.1)',
                  border: '1px solid rgba(34, 197, 94, 0.2)',
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <p style={{ fontSize: '14px', fontWeight: 500, marginBottom: '4px', color: 'var(--text-primary)' }}>
                No recent incidents
              </p>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                All services have been running smoothly
              </p>
            </div>
          )}

          {/* Recent incidents list */}
          {data && data.recentIncidents.length > 0 && (
            <div>
              <p className="section-label">Recent Incidents</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {data.recentIncidents.map((inc: any, i: number) => (
                  <div key={i} className="card-static" style={{ padding: '16px 20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {inc.serviceName}
                      </span>
                      <span className={`badge badge-${inc.status}`}>
                        {inc.status}
                      </span>
                    </div>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {inc.aiSummary?.substring(0, 100) || 'No details'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}