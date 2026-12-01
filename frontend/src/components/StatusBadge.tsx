interface StatusBadgeProps {
  status: 'open' | 'investigating' | 'resolved'
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = {
    open: { label: 'Open', className: 'badge-open' },
    investigating: { label: 'Investigating', className: 'badge-investigating' },
    resolved: { label: 'Resolved', className: 'badge-resolved' },
  }

  const { label, className } = config[status] || config.open

  return (
    <span className={`badge ${className}`}>
      {label}
    </span>
  )
}
