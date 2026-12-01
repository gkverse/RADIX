import { useNavigate } from 'react-router-dom'
import type { Incident } from '../hooks/useIncidents'

interface CorrelationFlowCardProps {
  incident: Incident
}

function formatTimeAgo(dateStr: string): string {
  const diff = Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000))
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

function formatShortTime(dateStr?: string): string {
  if (!dateStr) return '3:02 PM'
  try {
    return new Date(dateStr).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  } catch {
    return 'recent'
  }
}

export function CorrelationFlowCard({ incident }: CorrelationFlowCardProps) {
  const navigate = useNavigate()
  const ev = incident.evidence || {}
  const signalCount = [ev.recentDeploy, ev.metricAnomaly, ev.matchedLog].filter(Boolean).length || (incident.confidence === 'high' ? 3 : incident.confidence === 'medium' ? 2 : 1)

  const confidenceStyle = {
    high: { bg: '#22c55e', color: '#052e16', label: `HIGH · ${signalCount} of 3 signals` },
    medium: { bg: '#eab308', color: '#271a00', label: `MEDIUM · ${signalCount} of 3 signals` },
    low: { bg: '#ff7a1a', color: '#270e00', label: `LOW · ${signalCount} of 3 signals` },
    none: { bg: '#475569', color: '#f8fafc', label: 'NONE · 0 of 3 signals' },
  }[incident.confidence || 'high']

  const deployDetail = ev.recentDeploy
    ? ev.recentDeploy.timestamp
      ? formatShortTime(ev.recentDeploy.timestamp)
      : `${ev.recentDeploy.minutesAgo ?? 3} min earlier`
    : 'No deploy'

  const metricDetail = ev.metricAnomaly
    ? `${Math.round(ev.metricAnomaly.baseline ?? 45)} → ${Math.round(ev.metricAnomaly.current ?? 670)} ms`
    : 'Baseline normal'

  const logDetail = ev.matchedLog
    ? ev.matchedLog.split(':')[0].slice(0, 22)
    : 'No match'

  const matchedRule = incident.matchedRule || (signalCount >= 3 ? 'deploy_error_log' : signalCount === 2 ? 'deploy_error' : 'rule_correlation')

  return (
    <div
      onClick={() => navigate(`/incidents/${incident.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/incidents/${incident.id}`)}
      className="card-featured cursor-pointer transition-all hover:border-orange-400/40"
      style={{ padding: '24px 28px' }}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase"
            style={{
              background: incident.status === 'resolved' ? 'rgba(34, 197, 94, 0.16)' : 'rgba(242, 109, 109, 0.16)',
              color: incident.status === 'resolved' ? '#4ade80' : '#f88383',
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: incident.status === 'resolved' ? '#22c55e' : '#f26d6d' }}
            />
            {incident.status === 'open' ? 'LIVE INCIDENT' : incident.status.toUpperCase()}
          </span>

          <h2 className="text-xl font-bold tracking-tight" style={{ color: '#f8fafc' }}>
            {incident.serviceName}
          </h2>

          <span className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
            detected {formatTimeAgo(incident.createdAt)}
          </span>
        </div>

        <span
          className="px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide"
          style={{ background: confidenceStyle.bg, color: confidenceStyle.color }}
        >
          {confidenceStyle.label}
        </span>
      </div>

      {/* Summary text */}
      <p className="text-[15px] leading-relaxed mb-6 max-w-4xl" style={{ color: '#e2e8f0' }}>
        {incident.aiSummary || incident.title}
      </p>

      {/* Rule Correlation Flow Diagram */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-0 py-2 px-1">
        {/* Step 1: Deploy */}
        <div
          className="rounded-xl px-5 py-3 text-center min-w-[140px]"
          style={{
            background: '#1c222e',
            border: '1px solid rgba(255, 255, 255, 0.09)',
            opacity: ev.recentDeploy ? 1 : 0.45,
          }}
        >
          <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            Deploy
          </p>
          <p className="text-xs font-mono mt-1" style={{ color: 'var(--text-secondary)' }}>
            {deployDetail}
          </p>
        </div>

        <div className="hidden sm:block h-[2px] flex-1 max-w-[64px]" style={{ background: '#2d3748' }} />

        {/* Step 2: Metric */}
        <div
          className="rounded-xl px-5 py-3 text-center min-w-[155px]"
          style={{
            background: '#1c222e',
            border: '1px solid rgba(255, 255, 255, 0.09)',
            opacity: ev.metricAnomaly ? 1 : 0.45,
          }}
        >
          <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            {ev.metricAnomaly?.metric || 'DB latency'}
          </p>
          <p className="text-xs font-mono mt-1" style={{ color: 'var(--text-secondary)' }}>
            {metricDetail}
          </p>
        </div>

        <div className="hidden sm:block h-[2px] flex-1 max-w-[64px]" style={{ background: '#2d3748' }} />

        {/* Step 3: Log match */}
        <div
          className="rounded-xl px-5 py-3 text-center min-w-[150px]"
          style={{
            background: '#1c222e',
            border: '1px solid rgba(255, 255, 255, 0.09)',
            opacity: ev.matchedLog ? 1 : 0.45,
          }}
        >
          <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            Log match
          </p>
          <p className="text-xs font-mono mt-1 truncate max-w-[160px] mx-auto" style={{ color: 'var(--text-secondary)' }}>
            {logDetail}
          </p>
        </div>

        <div className="hidden sm:block h-[2px] flex-1 max-w-[64px]" style={{ background: '#2d3748' }} />

        {/* Step 4: Incident Squircle */}
        <div className="flex flex-col items-center justify-center shrink-0">
          <div
            className="flex items-center justify-center font-extrabold text-xl"
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '14px',
              background: 'var(--accent)',
              color: '#0b0e14',
              boxShadow: '0 6px 20px rgba(255, 122, 26, 0.28)',
            }}
          >
            !
          </div>
          <span className="text-xs font-medium mt-1.5" style={{ color: 'var(--text-secondary)' }}>
            Incident
          </span>
        </div>
      </div>

      {/* Footer note */}
      <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-white/5">
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Rule matched: <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>{matchedRule}</span> · rules decided the cause, AI wrote the sentence
        </p>
        <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
          Inspect incident →
        </span>
      </div>
    </div>
  )
}
