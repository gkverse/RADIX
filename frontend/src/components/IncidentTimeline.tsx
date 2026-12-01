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
    <div className="card-static" style={{ padding: '22px 26px' }}>
      <h3 className="text-[15px] font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
        Incident Timeline
      </h3>
      <div className="flex items-start overflow-x-auto pb-2 gap-0">
        {events.map((event, index) => (
          <div key={index} className="flex items-start shrink-0">
            <div className="flex flex-col items-center min-w-[130px]">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-base mb-2"
                style={{
                  background: '#1c222e',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                {event.icon}
              </div>
              <p className="text-xs font-semibold text-center mb-0.5" style={{ color: 'var(--text-primary)' }}>
                {event.label}
              </p>
              <p className="text-[11px] font-mono text-center mb-1" style={{ color: 'var(--text-muted)' }}>
                {event.detail}
              </p>
              <p className="text-[11px] font-mono text-center" style={{ color: 'var(--accent)' }}>
                {event.time}
              </p>
            </div>

            {index < events.length - 1 && (
              <div className="flex items-center self-center mt-[-22px]">
                <div className="w-10 h-[2px]" style={{ background: '#2d3748' }} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
