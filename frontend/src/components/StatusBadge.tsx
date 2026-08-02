interface StatusBadgeProps {
  status: 'open' | 'investigating' | 'resolved'
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = {
    open: { label: 'Open', className: 'badge-open' },
    investigating: { label: 'Investigating', className: 'badge-investigating' },
    resolved: { label: 'Resolved', className: 'badge-resolved' },
  }

  const { label, className } = config[status]

  return (
    <span className={`badge ${className}`}>
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{
          backgroundColor: status === 'open' ? '#ef4444' : status === 'investigating' ? '#3b82f6' : '#22c55e',
        }}
      />
      {label}
    </span>
  )
}
