interface ServiceHealthCardProps {
  serviceName: string
  errorRate: number
  responseTime: number
  cpu: number
  lastUpdated: string
}

export function ServiceHealthCard({ serviceName, errorRate, responseTime, cpu, lastUpdated }: ServiceHealthCardProps) {
  const status = errorRate > 20 ? 'down' : errorRate > 5 ? 'degraded' : 'healthy'
  const statusLabel = status === 'down' ? 'Down' : status === 'degraded' ? 'Degraded' : 'Healthy'

  return (
    <div className="card p-5 cursor-default">
      {/* Header row */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className={`status-dot ${status}`} />
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            {serviceName}
          </h3>
        </div>
        <span
          className="text-[10px] font-mono px-2 py-0.5 rounded-full"
          style={{
            background:
              status === 'healthy' ? 'rgba(34, 197, 94, 0.1)'
                : status === 'degraded' ? 'rgba(234, 179, 8, 0.1)'
                : 'rgba(239, 68, 68, 0.1)',
            color:
              status === 'healthy' ? '#4ade80'
                : status === 'degraded' ? '#facc15'
                : '#f87171',
            border: `1px solid ${
              status === 'healthy' ? 'rgba(34, 197, 94, 0.2)'
                : status === 'degraded' ? 'rgba(234, 179, 8, 0.2)'
                : 'rgba(239, 68, 68, 0.2)'
            }`,
          }}
        >
          {statusLabel}
        </span>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-3 gap-3">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-wider mb-0.5" style={{ color: 'var(--text-muted)' }}>
            Error Rate
          </p>
          <p className="text-base font-bold" style={{ color: errorRate > 5 ? '#f87171' : 'var(--text-primary)' }}>
            {errorRate.toFixed(1)}%
          </p>
        </div>
        <div>
          <p className="text-[10px] font-mono uppercase tracking-wider mb-0.5" style={{ color: 'var(--text-muted)' }}>
            Response
          </p>
          <p className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            {responseTime}ms
          </p>
        </div>
        <div>
          <p className="text-[10px] font-mono uppercase tracking-wider mb-0.5" style={{ color: 'var(--text-muted)' }}>
            CPU
          </p>
          <p className="text-base font-bold" style={{ color: cpu > 80 ? '#f87171' : 'var(--text-primary)' }}>
            {cpu}%
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-3 pt-3 border-t border-[var(--border-subtle)]">
        <p className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
          Updated {lastUpdated}
        </p>
      </div>
    </div>
  )
}