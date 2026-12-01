interface ArcGaugeProps {
  title: string
  serviceName: string
  valueDisplay: string
  percentage: number
  color: string
  badgeText: string
  badgeBg: string
  badgeColor: string
  subtitle: string
}

export function ArcGauge({
  title,
  serviceName,
  valueDisplay,
  percentage,
  color,
  badgeText,
  badgeBg,
  badgeColor,
  subtitle,
}: ArcGaugeProps) {
  const clamped = Math.max(0, Math.min(100, percentage))
  const size = 128
  const strokeWidth = 10
  const radius = (size - strokeWidth) / 2
  const center = size / 2

  // 250-degree arc starting at 145 deg (bottom-left) to 395 deg (bottom-right)
  const totalAngle = 250
  const circumference = 2 * Math.PI * radius
  const arcLength = (totalAngle / 360) * circumference
  const filledLength = (clamped / 100) * arcLength

  return (
    <div className="card-static flex items-center gap-5" style={{ padding: '22px 24px' }}>
      {/* SVG Gauge */}
      <div className="relative shrink-0" style={{ width: `${size}px`, height: `${size}px` }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Track */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#202736"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            transform={`rotate(145 ${center} ${center})`}
          />
          {/* Progress */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${filledLength} ${circumference}`}
            transform={`rotate(145 ${center} ${center})`}
            style={{ transition: 'stroke-dasharray 500ms ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center pt-1">
          <span
            className="font-bold tracking-tight"
            style={{ fontSize: valueDisplay.length > 5 ? '20px' : '24px', color: '#f8fafc' }}
          >
            {valueDisplay}
          </span>
        </div>
      </div>

      {/* Right Details */}
      <div className="min-w-0 flex-1">
        <h3 className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
          {title}
        </h3>
        <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>
          {serviceName}
        </p>

        <div className="mt-2.5 mb-2.5">
          <span
            className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold"
            style={{ background: badgeBg, color: badgeColor }}
          >
            {badgeText}
          </span>
        </div>

        <p className="text-xs leading-snug" style={{ color: 'var(--text-muted)' }}>
          {subtitle}
        </p>
      </div>
    </div>
  )
}
