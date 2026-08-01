interface SimilarIncident {
  id: string
  serviceName: string
  title: string
  similarity: number
  status: 'resolved' | 'open' | 'investigating'
  createdAt: string
}

interface SimilarIncidentsPanelProps {
  currentIncidentId: string
  incidents: SimilarIncident[]
  onSelectIncident?: (id: string) => void
  loading?: boolean
}

export function SimilarIncidentsPanel({
  currentIncidentId,
  incidents,
  onSelectIncident,
  loading = false,
}: SimilarIncidentsPanelProps) {
  const getSimilarityColor = (similarity: number) => {
    if (similarity >= 80) return 'bg-red-900 text-red-200'
    if (similarity >= 60) return 'bg-yellow-900 text-yellow-200'
    return 'bg-blue-900 text-blue-200'
  }

  const getSimilarityLabel = (similarity: number) => {
    if (similarity >= 80) return 'Very Similar'
    if (similarity >= 60) return 'Similar'
    return 'Somewhat Similar'
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved':
        return 'text-green-400'
      case 'investigating':
        return 'text-blue-400'
      case 'open':
        return 'text-red-400'
      default:
        return 'text-gray-400'
    }
  }

  if (loading) {
    return (
      <div className="card">
        <h2 className="text-lg font-bold mb-4">Similar Incidents</h2>
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton h-16"></div>
          ))}
        </div>
      </div>
    )
  }

  if (incidents.length === 0) {
    return (
      <div className="card text-center py-8">
        <h2 className="text-lg font-bold mb-2">Similar Incidents</h2>
        <p className="text-gray-400">No similar incidents found</p>
      </div>
    )
  }

  return (
    <div className="card space-y-4">
      <h2 className="text-lg font-bold">Similar Incidents ({incidents.length})</h2>
      <p className="text-sm text-gray-400">
        Based on error patterns and metrics
      </p>

      <div className="space-y-3">
        {incidents
          .filter((incident) => incident.id !== currentIncidentId)
          .slice(0, 5)
          .map((incident) => (
            <div
              key={incident.id}
              onClick={() => onSelectIncident?.(incident.id)}
              className="bg-dark-900 border border-dark-100 rounded-lg p-3 cursor-pointer hover:border-blue-500 transition-colors group"
            >
              {/* Header */}
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1">
                  <h3 className="font-semibold text-sm group-hover:text-blue-400 transition-colors">
                    {incident.serviceName}
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">{incident.title}</p>
                </div>

                {/* Similarity Badge */}
                <span
                  className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ml-2 ${getSimilarityColor(
                    incident.similarity
                  )}`}
                >
                  {incident.similarity}% Match
                </span>
              </div>

              {/* Status & Time */}
              <div className="flex justify-between items-center text-xs">
                <span className={`font-medium ${getStatusColor(incident.status)}`}>
                  {incident.status.toUpperCase()}
                </span>
                <span className="text-gray-500">
                  {new Date(incident.createdAt).toLocaleDateString()}
                </span>
              </div>

              {/* Similarity Meter */}
              <div className="mt-2 h-1 bg-dark-800 rounded-full overflow-hidden">
                <div
                  className={`h-full ${
                    incident.similarity >= 80
                      ? 'bg-red-500'
                      : incident.similarity >= 60
                      ? 'bg-yellow-500'
                      : 'bg-blue-500'
                  }`}
                  style={{ width: `${incident.similarity}%` }}
                ></div>
              </div>
            </div>
          ))}
      </div>

      {/* View All Link */}
      {incidents.length > 5 && (
        <button className="w-full text-center text-blue-400 hover:text-blue-300 text-sm font-medium py-2 transition-colors">
          View all {incidents.length} incidents
        </button>
      )}
    </div>
  )
}