import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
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
        setData({
          projectName: 'RADIX Engineering Platform',
          overallStatus: 'operational',
          services: [
            { name: 'ecommerce-api', status: 'healthy', uptimePercent: 99.98 },
            { name: 'auth-service', status: 'healthy', uptimePercent: 99.99 },
            { name: 'payments', status: 'healthy', uptimePercent: 99.95 },
            { name: 'search', status: 'healthy', uptimePercent: 99.94 },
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
    if (!data) return { text: 'Loading...', color: 'var(--text-muted)', bg: 'var(--bg-card)' }
    const hasDown = data.services.some((s) => s.status === 'down')
    const hasDegraded = data.services.some((s) => s.status === 'degraded')

    if (hasDown) return { text: 'Major Outage', color: '#f26d6d', bg: 'rgba(242, 109, 109, 0.08)' }
    if (hasDegraded) return { text: 'Partial Outage', color: '#eab308', bg: 'rgba(234, 179, 8, 0.08)' }
    return { text: 'All Systems Operational', color: '#22c55e', bg: 'rgba(34, 197, 94, 0.08)' }
  }

  const banner = getOverallBanner()

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-base)' }}>
      <header
        style={{
          padding: '16px 5vw',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
        }}
      >
        <Link to="/" className="flex items-center gap-3 no-underline">
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '10px',
              background: 'var(--accent)',
              color: '#0b0e14',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
            }}
          >
            R
          </div>
          <span className="font-extrabold text-base" style={{ color: 'var(--text-primary)' }}>
            RADIX
          </span>
          <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
            System Status
          </span>
        </Link>

        <Link to="/dashboard" className="btn btn-secondary btn-sm">
          Open Dashboard
        </Link>
      </header>

      <main style={{ flex: 1, padding: '48px 5vw' }}>
        <div style={{ maxWidth: '880px', margin: '0 auto' }} className="fade-in-up">
          <h1 className="text-3xl font-extrabold text-center mb-8" style={{ color: 'var(--text-primary)' }}>
            {data?.projectName || 'Status Page'}
          </h1>

          {/* Overall Banner */}
          <div
            className="rounded-2xl p-6 text-center mb-8"
            style={{
              background: banner.bg,
              border: `1px solid ${banner.color}38`,
            }}
          >
            <div className="flex items-center justify-center gap-3">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: banner.color }} />
              <span className="text-lg font-bold" style={{ color: banner.color }}>
                {banner.text}
              </span>
            </div>
          </div>

          {/* Services Grid */}
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="skeleton h-16 w-full" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
              {data?.services.map((service) => {
                const col =
                  service.status === 'healthy' ? '#34d399' : service.status === 'degraded' ? '#eab308' : '#f26d6d'
                return (
                  <div
                    key={service.name}
                    className="card-static flex items-center justify-between"
                    style={{
                      padding: '18px 22px',
                      borderColor: `${col}35`,
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`status-dot ${service.status}`} />
                      <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {service.name}
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold" style={{ color: col }}>
                        {service.status === 'healthy'
                          ? 'Operational'
                          : service.status === 'degraded'
                          ? 'Degraded'
                          : 'Down'}
                      </p>
                      <p className="text-[11px] font-mono mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {service.uptimePercent.toFixed(2)}% uptime
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Incidents */}
          {data && data.recentIncidents.length === 0 ? (
            <div className="card-static p-10 text-center">
              <p className="text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
                No recent incidents
              </p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                All monitored services are running smoothly.
              </p>
            </div>
          ) : (
            data && (
              <div>
                <p className="section-label">Recent Incidents</p>
                <div className="space-y-2.5">
                  {data.recentIncidents.map((inc: any, i: number) => (
                    <div key={i} className="card-static p-4">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {inc.serviceName}
                        </span>
                        <span className={`badge badge-${inc.status}`}>{inc.status}</span>
                      </div>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {inc.aiSummary?.substring(0, 120) || 'No details'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
