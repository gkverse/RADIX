interface TimelineEvent {
  icon: string
  label: string
  detail: string
  time: string
}

interface IncidentTimelineProps {
  events: TimelineEvent[]
}

export function IncidentTimeline({ events }: IncidentTimelineProps) {
  if (!events || events.length === 0) return null

  return (
    <div className="card-static p-6">
      <h3 className="section-label">Incident Timeline</h3>
      <div className="flex items-start overflow-x-auto pb-2 gap-0">
        {events.map((event, index) => (
          <div key={index} className="flex items-start flex-shrink-0">
            {/* Event node */}
            <div className="flex flex-col items-center min-w-[140px]">
              {/* Icon circle */}
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-lg mb-2"
                style={{
                  background: 'var(--accent-subtle)',
                  border: '1px solid var(--accent-border)',
                }}
              >
                {event.icon}
              </div>
              {/* Label */}
              <p className="text-xs font-semibold text-center mb-0.5" style={{ color: 'var(--text-primary)' }}>
                {event.label}
              </p>
              {/* Detail */}
              <p className="text-[10px] font-mono text-center mb-1" style={{ color: 'var(--text-muted)' }}>
                {event.detail}
              </p>
              {/* Time */}
              <p className="text-[10px] font-mono text-center" style={{ color: 'var(--accent)' }}>
                {event.time}
              </p>
            </div>

            {/* Connecting line */}
            {index < events.length - 1 && (
              <div className="flex items-center self-center mt-[-20px]">
                <div
                  className="w-8 h-[2px]"
                  style={{ background: 'linear-gradient(90deg, var(--accent-border), var(--accent), var(--accent-border))' }}
                />
                <svg width="8" height="8" viewBox="0 0 8 8" fill="var(--accent)" className="flex-shrink-0 -ml-1">
                  <path d="M0 0L8 4L0 8z" />
                </svg>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
