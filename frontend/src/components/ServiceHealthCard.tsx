interface ServiceHealthCardProps {
  serviceName: string
  errorRate: number
  responseTime: number
  cpu: number
  lastUpdated: string
}

export function ServiceHealthCard({
  serviceName,
  errorRate,
  responseTime,
  cpu,
  lastUpdated,
}: ServiceHealthCardProps) {
  const getStatusColor = () => {
    if (errorRate > 20) return 'bg-red-500'
    if (errorRate > 5) return 'bg-yellow-500'
    return 'bg-green-500'
  }

  const getStatusText = () => {
    if (errorRate > 20) return 'DOWN'
    if (errorRate > 5) return 'DEGRADED'
    return 'HEALTHY'
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-lg">{serviceName}</h3>
        <div className={`w-4 h-4 rounded-full ${getStatusColor()} animate-pulse`}></div>
      </div>

      <div className="space-y-2 text-sm text-gray-400">
        <div className="flex justify-between">
          <span>Status:</span>
          <span className={`font-medium ${
            getStatusText() === 'HEALTHY' ? 'text-green-400' :
            getStatusText() === 'DEGRADED' ? 'text-yellow-400' :
            'text-red-400'
          }`}>
            {getStatusText()}
          </span>
        </div>

        <div className="flex justify-between">
          <span>Error Rate:</span>
          <span className="text-gray-300">{errorRate.toFixed(2)}%</span>
        </div>

        <div className="flex justify-between">
          <span>Response Time:</span>
          <span className="text-gray-300">{responseTime.toFixed(0)}ms</span>
        </div>

        <div className="flex justify-between">
          <span>CPU:</span>
          <span className="text-gray-300">{cpu.toFixed(1)}%</span>
        </div>

        <div className="flex justify-between pt-2 border-t border-dark-800">
          <span>Last Updated:</span>
          <span className="text-gray-500 text-xs">{lastUpdated}</span>
        </div>
      </div>
    </div>
  )
}