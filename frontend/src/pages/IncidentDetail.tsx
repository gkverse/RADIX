import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { incidentsAPI, api } from '../lib/api'
import { useSocket } from '../hooks/useSocket'
import { DashboardLayout } from '../components/DashboardLayout'
import { ConfidenceBadge } from '../components/ConfidenceBadge'
import { StatusBadge } from '../components/StatusBadge'
import { EvidenceList } from '../components/EvidenceList'
import { IncidentTimeline } from '../components/IncidentTimeline'
import { PostmortemDisplay } from '../components/PostmortemDisplay'
import { SimilarIncidentsPanel } from '../components/SimilarIncidentsPanel'
import { LoadingSkeleton } from '../components/LoadingSkeleton'

export function IncidentDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const socket = useSocket()
  const [incident, setIncident] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [comments, setComments] = useState<any[]>([])
  const [similar, setSimilar] = useState<any[]>([])
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false)

  useEffect(() => {
    const fetchIncident = async () => {
      try {
        const res = await incidentsAPI.get(id!)
        setIncident(res.data)
        setComments(res.data.comments || [])
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    const fetchSimilar = async () => {
      try {
        const res = await api.get(`/api/incidents/${id}/similar`)
        setSimilar(res.data.incidents || [])
      } catch {
        // Similar incidents are optional
      }
    }

    if (id) {
      fetchIncident()
      fetchSimilar()
    }
  }, [id])

  // Listen for real-time comments
  useEffect(() => {
    if (!socket || !id) return

    socket.on('comment:new', (data) => {
      if (data.incidentId === id) {
        setComments((prev) => [...prev, data])
      }
    })

    socket.on('incident:updated', (data) => {
      if (data.incidentId === id) {
        setIncident((prev: any) => ({ ...prev, ...data }))
      }
    })

    return () => {
      socket.off('comment:new')
      socket.off('incident:updated')
    }
  }, [socket, id])

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!comment.trim() || !id) return

    setSubmitting(true)
    try {
      await incidentsAPI.addComment(id, comment)
      setComment('')
    } catch {
      alert('Failed to add comment')
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusChange = async (newStatus: string) => {
    if (!id) return
    try {
      await incidentsAPI.updateStatus(id, newStatus as any)
      setIncident({ ...incident, status: newStatus })
    } catch {
      alert('Failed to update status')
    }
  }

  const handleFeedback = async (accurate: boolean) => {
    if (!id || feedbackSubmitted) return
    try {
      await api.post(`/api/incidents/${id}/feedback`, { accurate })
      setFeedbackSubmitted(true)
    } catch {
      // Feedback is optional
    }
  }

  // Build timeline events from evidence
  const buildTimeline = () => {
    if (!incident?.evidence) return []
    const events: any[] = []

    if (incident.evidence.recentDeploy) {
      events.push({
        icon: '🚀',
        label: 'Deploy',
        detail: incident.evidence.recentDeploy.commitSha?.substring(0, 7) || 'commit',
        time: `${incident.evidence.recentDeploy.minutesAgo || '?'} min ago`,
      })
    }

    if (incident.evidence.metricAnomaly) {
      const m = incident.evidence.metricAnomaly
      events.push({
        icon: '📈',
        label: `${m.metric || 'Metric'} Spike`,
        detail: `+${((m.current / m.baseline - 1) * 100).toFixed(0)}%`,
        time: 'Detected',
      })
    }

    if (incident.evidence.matchedLog) {
      events.push({
        icon: '📋',
        label: 'Log Match',
        detail: 'keyword found',
        time: 'Correlated',
      })
    }

    events.push({
      icon: '🔴',
      label: 'Incident',
      detail: incident.confidence?.toUpperCase() || 'CREATED',
      time: incident.createdAt ? new Date(incident.createdAt).toLocaleTimeString() : 'Now',
    })

    return events
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl space-y-6">
          <LoadingSkeleton type="text" count={8} />
        </div>
      </DashboardLayout>
    )
  }

  if (error || !incident) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-20">
          <div className="card-static p-8 text-center max-w-md">
            <div className="w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center" style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
            <h2 className="text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
              {error ? 'Error loading incident' : 'Incident not found'}
            </h2>
            <p className="text-sm mb-5" style={{ color: 'var(--text-muted)' }}>
              {error || 'The requested incident could not be found.'}
            </p>
            <button onClick={() => navigate('/dashboard')} className="btn btn-primary">
              Back to Dashboard
            </button>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl space-y-6 fade-in-up">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="btn btn-ghost btn-sm"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <div>
              <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {incident.serviceName}
              </h1>
              <p className="text-xs font-mono mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Detected {incident.createdAt ? new Date(incident.createdAt).toLocaleString() : 'recently'}
                {incident.resolvedAt && ` · Resolved ${new Date(incident.resolvedAt).toLocaleString()}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={incident.status} />
            <ConfidenceBadge confidence={incident.confidence} />
          </div>
        </div>

        {/* Status Actions */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium mr-2" style={{ color: 'var(--text-muted)' }}>Update status:</span>
          {['open', 'investigating', 'resolved'].map((s) => (
            <button
              key={s}
              onClick={() => handleStatusChange(s)}
              className={`btn btn-sm ${incident.status === s ? 'btn-primary' : 'btn-secondary'}`}
            >
              {s === 'open' ? '🔴 Open' : s === 'investigating' ? '🔍 Investigating' : '✅ Resolved'}
            </button>
          ))}
        </div>

        {/* AI Summary */}
        <div
          className="callout p-5 rounded-lg"
          style={{
            background: 'rgba(232, 101, 26, 0.06)',
            borderLeftColor: 'var(--accent)',
            borderLeftWidth: '3px',
          }}
        >
          <div className="flex items-center gap-2 mb-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>
              AI-Generated Summary
            </h3>
          </div>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {incident.aiSummary || 'No summary available for this incident.'}
          </p>
          {!feedbackSubmitted ? (
            <div className="flex items-center gap-2 mt-3">
              <button
                onClick={() => handleFeedback(true)}
                className="btn btn-ghost btn-sm text-xs"
              >
                👍 Accurate
              </button>
              <button
                onClick={() => handleFeedback(false)}
                className="btn btn-ghost btn-sm text-xs"
              >
                👎 Inaccurate
              </button>
            </div>
          ) : (
            <p className="text-xs mt-3" style={{ color: 'var(--text-muted)' }}>
              ✓ Feedback submitted — thank you
            </p>
          )}
        </div>

        {/* Evidence */}
        <section>
          <p className="section-label">Evidence</p>
          <EvidenceList evidence={incident.evidence || {}} confidence={incident.confidence} />
        </section>

        {/* Confidence Badge (Large) */}
        <section>
          <p className="section-label">Confidence Level</p>
          <ConfidenceBadge
            confidence={incident.confidence}
            score={incident.evidence ? Object.values(incident.evidence).filter(Boolean).length : 0}
            total={3}
            size="lg"
          />
        </section>

        {/* Timeline */}
        <section>
          <IncidentTimeline events={buildTimeline()} />
        </section>

        {/* Postmortem */}
        {incident.postmortem && (
          <section>
            <p className="section-label">Postmortem</p>
            <PostmortemDisplay
              postmortem={incident.postmortem}
              generatedAt={incident.postmortemGeneratedAt}
            />
          </section>
        )}

        {/* Similar Incidents */}
        {similar.length > 0 && (
          <section>
            <p className="section-label">Similar Incidents</p>
            <SimilarIncidentsPanel incidents={similar} />
          </section>
        )}

        {/* Comments */}
        <section>
          <p className="section-label">Discussion ({comments.length})</p>
          <div className="space-y-2">
            {comments.length === 0 ? (
              <div className="card-static p-6 text-center">
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  No comments yet — start the discussion
                </p>
              </div>
            ) : (
              comments.map((c, i) => (
                <div key={c.id || i} className="card-static p-4 fade-in">
                  <div className="flex items-start gap-3">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                      style={{ background: 'var(--accent-subtle)', color: 'var(--accent)', border: '1px solid var(--accent-border)' }}
                    >
                      {(c.userName || c.userId || 'U').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {c.userName || 'Team Member'}
                        </span>
                        <span className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                          {c.createdAt ? new Date(c.createdAt).toLocaleString() : 'just now'}
                        </span>
                      </div>
                      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                        {c.message}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}

            {/* Comment form */}
            <form onSubmit={handleAddComment} className="mt-4 space-y-3">
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment..."
                className="input"
                rows={3}
              />
              <button
                type="submit"
                disabled={submitting || !comment.trim()}
                className="btn btn-primary btn-sm"
                style={{ opacity: submitting || !comment.trim() ? 0.5 : 1 }}
              >
                {submitting ? 'Posting...' : 'Post Comment'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </DashboardLayout>
  )
}