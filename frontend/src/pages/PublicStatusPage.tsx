import { useEffect, useState } from 'react'
import { metricsAPI } from '../lib/api'
import { ServiceHealthCard } from '../components/ServiceHealthCard'
import { LoadingSkeleton } from '../components/LoadingSkeleton'

export function PublicStatusPage() {
  const [services, setServices] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [uptime, setUptime] = useState('99.9%')

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        await metricsAPI.latest()
        // Mock services for demo
        setServices([
          { name: 'API Gateway', errorRate: 0.5, responseTime: 120, cpu: 25 },
          { name: 'Database', errorRate: 1.2, responseTime: 45, cpu: 35 },
          { name: 'Cache Service', errorRate: 0.1, responseTime: 5, cpu: 15 },
          { name: 'Auth Service', errorRate: 0.0, responseTime: 50, cpu: 20 },
        ])
      } catch (err) {
        console.error('Failed to fetch metrics')
      } finally {
        setLoading(false)
      }
    }

    fetchMetrics()
  }, [])

  const getOverallStatus = () => {
    if (services.length === 0) return 'unknown'
    const avgErrorRate = services.reduce((sum, s) => sum + s.errorRate, 0) / services.length
    if (avgErrorRate > 20) return 'down'
    if (avgErrorRate > 5) return 'degraded'
    return 'operational'
  }

  const statusColor = {
    operational: 'bg-green-900 text-green-200',
    degraded: 'bg-yellow-900 text-yellow-200',
    down: 'bg-red-900 text-red-200',
    unknown: 'bg-gray-900 text-gray-200',
  }

  const statusText = {
    operational: '✅ All Systems Operational',
    degraded: '⚠️ Degraded Performance',
    down: '🔴 Service Down',
    unknown: '❓ Unknown Status',
  }

  const status = getOverallStatus()

  return (
    <div className="min-h-screen bg-dark-950">
      {/* Header */}
      <header className="border-b border-dark-100 bg-dark-900">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <h1 className="text-4xl font-bold mb-2">System Status</h1>
          <p className="text-gray-400">Real-time status of all services</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-12 space-y-12">
        {/* Overall Status */}
        <section>
          <div className={`card p-8 ${statusColor[status as keyof typeof statusColor]}`}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold mb-2">
                  {statusText[status as keyof typeof statusText]}
                </h2>
                <p className="opacity-90">Last updated: just now</p>
              </div>
              <div className="text-right">
                <p className="text-5xl font-bold">{uptime}</p>
                <p className="text-sm opacity-90">30-day uptime</p>
              </div>
            </div>
          </div>
        </section>

        {/* Service Status Grid */}
        <section>
          <h2 className="text-2xl font-bold mb-6">Service Status</h2>
          {loading ? (
            <LoadingSkeleton type="service" count={4} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
          )}
        </section>

        {/* Status History */}
        <section>
          <h2 className="text-2xl font-bold mb-6">Recent Incidents</h2>
          <div className="space-y-3">
            <div className="card">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-green-400">✅ Incident Resolved</h3>
                  <p className="text-sm text-gray-400 mt-1">Database latency spike - Resolved</p>
                  <p className="text-xs text-gray-500 mt-2">2 hours ago</p>
                </div>
                <span className="px-2 py-1 rounded text-xs font-medium bg-green-900 text-green-200">
                  RESOLVED
                </span>
              </div>
            </div>

            <div className="card">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-yellow-400">⚠️ Degraded Performance</h3>
                  <p className="text-sm text-gray-400 mt-1">API Gateway experiencing high latency</p>
                  <p className="text-xs text-gray-500 mt-2">5 hours ago</p>
                </div>
                <span className="px-2 py-1 rounded text-xs font-medium bg-yellow-900 text-yellow-200">
                  DEGRADED
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Subscribe Section */}
        <section className="bg-blue-900 border-l-4 border-blue-400 p-6 rounded-r-lg">
          <h2 className="text-xl font-bold mb-2">Get Status Updates</h2>
          <p className="text-blue-100 mb-4">
            Subscribe to be notified of any service incidents or maintenance windows.
          </p>
          <div className="flex gap-2">
            <input
              type="email"
              placeholder="Enter your email"
              className="flex-1 bg-blue-800 border border-blue-600 rounded px-3 py-2 text-white placeholder-blue-300"
            />
            <button className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded font-medium">
              Subscribe
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}