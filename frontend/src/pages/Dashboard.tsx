import {  useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useProjects } from '../hooks/useProjects'
import { useIncidents } from '../hooks/useIncidents'
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates'
import { ServiceHealthCard } from '../components/ServiceHealthCard'
import { IncidentFeedItem } from '../components/IncidentFeedItem'
import { MetricsChart } from '../components/MetricsChart'
import { ServiceTopology } from '../components/ServiceTopology'
import { LoadingSkeleton } from '../components/LoadingSkeleton'

export function Dashboard() {
  const { user, logout } = useAuth()
  const { projects, loading: projectsLoading } = useProjects()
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

  // Real-time updates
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

  // Mock services
  const services = [
    { name: 'API Gateway', errorRate: 0.5, responseTime: 120, cpu: 25 },
    { name: 'Database', errorRate: 1.2, responseTime: 45, cpu: 35 },
    { name: 'Cache Service', errorRate: 0.1, responseTime: 5, cpu: 15 },
  ]

  return (
    <div className="min-h-screen bg-dark-950">
      {/* Header */}
      <header className="border-b border-dark-100 bg-dark-900 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">🚨 Engineering Intelligence</h1>
            <p className="text-sm text-gray-400">Real-time incident correlation</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-400">{user?.name}</span>
            <button
              onClick={logout}
              className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded text-sm font-medium"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 border-r border-dark-100 bg-dark-900 p-6 sticky top-16 h-[calc(100vh-64px)] overflow-y-auto">
          <div className="space-y-6">
            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Navigation
              </h2>
              <nav className="space-y-2">
                <a href="#" className="block px-3 py-2 rounded bg-blue-600 text-white text-sm font-medium">
                  Dashboard
                </a>
                <a href="#" className="block px-3 py-2 rounded hover:bg-dark-800 text-gray-400 text-sm">
                  Incidents
                </a>
                <a href="#" className="block px-3 py-2 rounded hover:bg-dark-800 text-gray-400 text-sm">
                  Team
                </a>
                <a href="#" className="block px-3 py-2 rounded hover:bg-dark-800 text-gray-400 text-sm">
                  Settings
                </a>
              </nav>
            </div>

            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Projects
              </h2>
              <div className="space-y-2">
                {projectsLoading ? (
                  <div className="px-3 py-2 text-sm text-gray-400">Loading...</div>
                ) : projects.length > 0 ? (
                  projects.map((project) => (
                    <div
                      key={project.id}
                      className="px-3 py-2 rounded bg-dark-800 text-sm text-gray-300 cursor-pointer hover:bg-dark-700"
                    >
                      {project.name}
                    </div>
                  ))
                ) : (
                  <div className="px-3 py-2 text-sm text-gray-400">No projects yet</div>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8">
          <div className="max-w-7xl mx-auto space-y-8">
            {/* Section 1: Service Health Cards */}
            <section>
              <h2 className="text-xl font-bold mb-4">Service Health</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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

            {/* Section 2: Metrics Chart */}
            <section>
              <h2 className="text-xl font-bold mb-4">Metrics Overview</h2>
              <div className="card">
                <MetricsChart data={metricsData} />
              </div>
            </section>

            {/* Section 3: Three.js Topology */}
            <section>
              <h2 className="text-xl font-bold mb-4">Service Topology (3D)</h2>
              <div className="card h-96">
                <ServiceTopology services={services} />
              </div>
            </section>

            {/* Section 4: Incident Feed */}
            <section>
              <h2 className="text-xl font-bold mb-4">Live Incident Feed</h2>
              <div className="space-y-3">
                {incidentsLoading ? (
                  <LoadingSkeleton type="incident" count={3} />
                ) : incidents.length > 0 ? (
                  incidents.map((incident) => (
                    <div key={incident.id} className="incident-new">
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
                  <div className="card text-gray-400 text-center py-8">
                    ✅ No incidents yet. Your app is healthy!
                  </div>
                )}
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  )
}