interface ServiceHealthCardProps {
  serviceName: string
  errorRate: number
  responseTime: number
  cpu?: number
  status?: 'healthy' | 'degraded' | 'down'
  selected?: boolean
  onClick?: () => void
  compact?: boolean
}

export function ServiceHealthCard({
  serviceName,
  errorRate,
  responseTime,
  cpu,
  status: explicitStatus,
  selected = false,
  onClick,
  compact = true,
}: ServiceHealthCardProps) {
  const status = explicitStatus || (errorRate > 20 ? 'down' : errorRate > 5 ? 'degraded' : 'healthy')

  const palette = {
    down: {
      bg: 'linear-gradient(145deg, rgba(242, 109, 109, 0.08) 0%, rgba(20, 25, 35, 0.95) 100%)',
      border: selected ? 'rgba(242, 109, 109, 0.65)' : 'rgba(242, 109, 109, 0.24)',
      text: '#f26d6d',
      label: 'Down',
    },
    degraded: {
      bg: 'linear-gradient(145deg, rgba(234, 179, 8, 0.08) 0%, rgba(20, 25, 35, 0.95) 100%)',
      border: selected ? 'rgba(234, 179, 8, 0.65)' : 'rgba(234, 179, 8, 0.24)',
      text: '#eab308',
      label: 'Degraded',
    },
    healthy: {
      bg: 'linear-gradient(145deg, rgba(34, 197, 94, 0.07) 0%, rgba(20, 25, 35, 0.95) 100%)',
      border: selected ? 'rgba(34, 197, 94, 0.65)' : 'rgba(34, 197, 94, 0.22)',
      text: '#34d399',
      label: 'Healthy',
    },
  }[status]

  if (compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full text-left rounded-2xl transition-all cursor-pointer"
        style={{
          padding: '20px 22px',
          background: palette.bg,
          border: `1px solid ${palette.border}`,
          boxShadow: selected ? `0 0 0 1px ${palette.border}` : 'none',
        }}
      >
        <p className="text-[15px] font-bold truncate" style={{ color: '#f8fafc' }}>
          {serviceName}
        </p>
        <p className="text-xs font-semibold mt-1" style={{ color: palette.text }}>
          {palette.label}
        </p>
        <p className="text-xs font-mono mt-4" style={{ color: 'var(--text-secondary)' }}>
          {errorRate.toFixed(1)}% · {Math.round(responseTime)} ms
        </p>
      </button>
    )
  }

  return (
    <div
      onClick={onClick}
      className="rounded-2xl transition-all"
      style={{
        padding: '22px 24px',
        background: palette.bg,
        border: `1px solid ${palette.border}`,
        cursor: onClick ? 'pointer' : 'default',
      }}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`status-dot ${status}`} />
          <h3 className="text-base font-bold truncate" style={{ color: 'var(--text-primary)' }}>
            {serviceName}
          </h3>
        </div>
        <span
          className="text-xs font-semibold px-2.5 py-1 rounded-full"
          style={{
            background: `${palette.text}1f`,
            color: palette.text,
          }}
        >
          {palette.label}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
            Error Rate
          </p>
          <p className="text-lg font-bold font-mono" style={{ color: errorRate > 5 ? '#f26d6d' : 'var(--text-primary)' }}>
            {errorRate.toFixed(1)}%
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
            Latency
          </p>
          <p className="text-lg font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
            {Math.round(responseTime)}ms
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
            CPU
          </p>
          <p className="text-lg font-bold font-mono" style={{ color: (cpu ?? 0) > 80 ? '#f26d6d' : 'var(--text-primary)' }}>
            {cpu ?? 25}%
          </p>
        </div>
      </div>
    </div>
  )
}
