import { useState } from 'react'

interface ErrorRateBarsProps {
  readings: number[]
  serviceName: string
  threshold?: number
}

export function ErrorRateBars({ readings, serviceName, threshold = 4.0 }: ErrorRateBarsProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const displayReadings = readings.slice(-12)
  const maxVal = Math.max(...displayReadings, threshold * 2, 10)
  const peakVal = Math.max(...displayReadings)
  const peakIdx = displayReadings.indexOf(peakVal)

  return (
    <div className="card-static flex flex-col justify-between h-full" style={{ padding: '22px 24px', minHeight: '240px' }}>
      <div className="flex items-center justify-between gap-2 mb-4">
        <h3 className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
          Error rate, last 12 readings
        </h3>
        <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
          {serviceName}
        </span>
      </div>

      {/* Bars Container */}
      <div className="relative flex-1 flex items-end gap-2.5 pt-8 pb-1" style={{ minHeight: '155px' }}>
        {displayReadings.map((val, idx) => {
          const isElevated = val > threshold
          const isPeak = idx === peakIdx && val > threshold
          const heightPct = Math.max(8, Math.round((val / maxVal) * 100))

          return (
            <div
              key={idx}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="relative flex-1 flex flex-col items-center justify-end h-full cursor-pointer group"
            >
              {/* Peak pill or hover pill */}
              {(isPeak || hoveredIdx === idx) && (
                <div
                  className="absolute -top-7 z-10 px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap shadow-md"
                  style={{
                    background: isElevated ? 'var(--accent)' : '#1e293b',
                    color: isElevated ? '#0b0e14' : '#f8fafc',
                    border: isElevated ? 'none' : '1px solid rgba(255,255,255,0.12)',
                  }}
                >
                  {val.toFixed(1)}%
                </div>
              )}

              {/* Bar */}
              <div
                className="w-full transition-all duration-300"
                style={{
                  height: `${heightPct}%`,
                  minHeight: '10px',
                  borderRadius: '6px 6px 3px 3px',
                  background: isElevated
                    ? hoveredIdx === idx
                      ? '#ff9843'
                      : '#ff8524'
                    : hoveredIdx === idx
                    ? '#34e8be'
                    : '#18d4a7',
                  opacity: hoveredIdx !== null && hoveredIdx !== idx ? 0.72 : 1,
                }}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}
