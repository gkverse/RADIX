interface IncidentFeedItemProps {
  serviceName: string
  aiSummary?: string
  confidence: 'high' | 'medium' | 'low' | 'none'
  status: 'open' | 'investigating' | 'resolved'
  createdAt: string
  onClick?: () => void
}

export function IncidentFeedItem({
  serviceName,
  aiSummary,
  confidence,
  status,
  createdAt,
  onClick,
}: IncidentFeedItemProps) {
  const getConfidenceColor = () => {
    switch (confidence) {
      case 'high':
        return 'bg-green-900 text-green-200'
      case 'medium':
        return 'bg-yellow-900 text-yellow-200'
      case 'low':
        return 'bg-orange-900 text-orange-200'
      default:
        return 'bg-gray-900 text-gray-200'
    }
  }

  const getStatusColor = () => {
    switch (status) {
      case 'open':
        return 'bg-red-900 text-red-200'
      case 'investigating':
        return 'bg-blue-900 text-blue-200'
      case 'resolved':
        return 'bg-green-900 text-green-200'
      default:
        return 'bg-gray-900 text-gray-200'
    }
  }

  const timeAgo = () => {
    const now = new Date()
    const created = new Date(createdAt)
    const diff = Math.floor((now.getTime() - created.getTime()) / 1000)

    if (diff < 60) return `${diff}s ago`
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
    return `${Math.floor(diff / 86400)}d ago`
  }

  return (
    <div
      onClick={onClick}
      className="card cursor-pointer hover:shadow-lg transition-all"
    >
      <div className="flex justify-between items-start gap-4">
        <div className="flex-1">
          <h3 className="font-semibold text-blue-400 mb-1">{serviceName}</h3>
          <p className="text-sm text-gray-400 line-clamp-2">
            {aiSummary || 'Incident detected'}
          </p>
          <p className="text-xs text-gray-500 mt-2">{timeAgo()}</p>
        </div>

        <div className="flex flex-col gap-2">
          <span
            className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${getConfidenceColor()}`}
          >
            {confidence.toUpperCase()}
          </span>
          <span
            className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${getStatusColor()}`}
          >
            {status.toUpperCase()}
          </span>
        </div>
      </div>
    </div>
  )
}