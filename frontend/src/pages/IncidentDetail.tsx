import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { incidentsAPI } from '../lib/api'
import { useSocket } from '../hooks/useSocket'
import { useAuth } from '../hooks/useAuth'
import { SAMPLE_INCIDENTS, SAMPLE_COMMENTS, SAMPLE_SIMILAR } from '../lib/sampleData'
import { DashboardLayout } from '../components/DashboardLayout'
import { ConfidenceBadge } from '../components/ConfidenceBadge'
import { StatusBadge } from '../components/StatusBadge'
import { EvidenceList } from '../components/EvidenceList'
import { PostmortemDisplay } from '../components/PostmortemDisplay'
import { SimilarIncidentsPanel } from '../components/SimilarIncidentsPanel'
import { LoadingSkeleton } from '../components/LoadingSkeleton'

function getDurationLabel(createdAt?: string, resolvedAt?: string | null): string {
  if (!createdAt) return '4 min'
  const start = new Date(createdAt).getTime()
  const end = resolvedAt ? new Date(resolvedAt).getTime() : Date.now()
  const mins = Math.max(1, Math.round((end - start) / 60000))
  if (mins < 60) return `${mins} min`
  const hrs = Math.floor(mins / 60)
  return `${hrs}h ${mins % 60}m`
}

export function IncidentDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const socket = useSocket()
  const { user } = useAuth()

  const [incident, setIncident] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [comments, setComments] = useState<any[]>([])
  const [similar, setSimilar] = useState<any[]>([])
  const [feedbackChoice, setFeedbackChoice] = useState<'up' | 'down' | null>(null)

  const isPreview = id?.startsWith('preview-')

  useEffect(() => {
    if (!id) return
    setLoading(true)
    setError('')

    if (isPreview) {
      const found = SAMPLE_INCIDENTS.find((item) => item.id === id) || SAMPLE_INCIDENTS[0]
      setIncident(found)
      setComments(SAMPLE_COMMENTS)
      setSimilar(SAMPLE_SIMILAR.filter((s) => s.id !== found.id))
      setFeedbackChoice(null)
      setLoading(false)
      return
    }

    const fetchAll = async () => {
      try {
        const [incRes, commentsRes, similarRes] = await Promise.all([
          incidentsAPI.get(id),
          incidentsAPI.getComments(id).catch(() => ({ data: { comments: [] } })),
          incidentsAPI.getSimilar(id).catch(() => ({ data: { similar: [] } })),
        ])

        const incData = incRes.data?.incident || incRes.data
        setIncident(incData)
        if (incData?.summaryAccurate === 'up' || incData?.summaryAccurate === 'down') {
          setFeedbackChoice(incData.summaryAccurate)
        }
        setComments(commentsRes.data?.comments || incData?.comments || [])
        setSimilar(similarRes.data?.similar || similarRes.data?.incidents || [])
      } catch (err: any) {
        setError(err.response?.data?.error || err.message || 'Failed to load incident')
      } finally {
        setLoading(false)
      }
    }

    fetchAll()
  }, [id, isPreview])

  // Real-time comments & status updates via Socket.IO
  useEffect(() => {
    if (!socket || !id || isPreview) return

    const onCommentNew = (data: any) => {
      if (data.incidentId === id) {
        const incoming = data.comment || data
        setComments((prev) => {
          if (incoming.id && prev.some((c) => c.id === incoming.id)) return prev
          return [...prev, incoming]
        })
      }
    }

    const onIncidentUpdated = (data: any) => {
      if (data.incidentId === id) {
        setIncident((prev: any) => ({ ...prev, ...data }))
      }
    }

    socket.on('comment:new', onCommentNew)
    socket.on('incident:updated', onIncidentUpdated)

    return () => {
      socket.off('comment:new', onCommentNew)
      socket.off('incident:updated', onIncidentUpdated)
    }
  }, [socket, id, isPreview])

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!comment.trim() || !id) return

    if (isPreview) {
      setComments((prev) => [
        ...prev,
        {
          id: `preview-c-${Date.now()}`,
          userName: user?.name || 'Garv',
          message: comment.trim(),
          createdAt: new Date().toISOString(),
        },
      ])
      setComment('')
      return
    }

    setSubmitting(true)
    try {
      const res = await incidentsAPI.addComment(id, comment.trim())
      const created = res.data?.comment
      if (created) {
        setComments((prev) => {
          if (prev.some((c) => c.id === created.id)) return prev
          return [...prev, created]
        })
      }
      setComment('')
    } catch {
      alert('Failed to add comment')
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusChange = async (newStatus: 'open' | 'investigating' | 'resolved') => {
    if (!id || !incident) return

    if (isPreview) {
      setIncident({
        ...incident,
        status: newStatus,
        resolvedAt: newStatus === 'resolved' ? new Date().toISOString() : null,
      })
      return
    }

    try {
      const res = await incidentsAPI.updateStatus(id, newStatus)
      const updated = res.data?.incident
      setIncident((prev: any) => ({
        ...prev,
        status: updated?.status || newStatus,
        resolvedAt: updated?.resolvedAt ?? (newStatus === 'resolved' ? new Date().toISOString() : null),
      }))
    } catch {
      alert('Failed to update status')
    }
  }

  const handleFeedback = async (accurate: boolean) => {
    if (!id) return
    const nextChoice = accurate ? 'up' : 'down'
    setFeedbackChoice(nextChoice)
    if (isPreview) return
    try {
      await incidentsAPI.submitFeedback(id, accurate)
    } catch {
      // Optional
    }
  }

  if (loading) {
    return (
      <DashboardLayout showHeader={false}>
        <div className="max-w-6xl mx-auto py-8 space-y-6">
          <LoadingSkeleton type="text" count={8} />
        </div>
      </DashboardLayout>
    )
  }

  if (error || !incident) {
    return (
      <DashboardLayout showHeader={false}>
        <div className="flex flex-col items-center justify-center py-24">
          <div className="card-static p-8 text-center max-w-md">
            <h2 className="text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
              {error ? 'Error loading incident' : 'Incident not found'}
            </h2>
            <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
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

  const evidenceCount = incident.evidence
    ? [incident.evidence.recentDeploy, incident.evidence.metricAnomaly, incident.evidence.matchedLog].filter(Boolean).length
    : undefined

  const detectedTime = incident.createdAt
    ? new Date(incident.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : '3:05 PM'

  return (
    <DashboardLayout showHeader={false}>
      <div className="max-w-[1380px] mx-auto py-4 sm:py-6 flex flex-col gap-6 fade-in-up">
        {/* Back link & Header matching Image 1 */}
        <div>
          <button
            type="button"
            onClick={() => navigate('/incidents')}
            className="inline-flex items-center gap-1.5 text-sm font-medium mb-3 transition-colors hover:text-white cursor-pointer bg-transparent border-0"
            style={{ color: 'var(--text-muted)' }}
          >
            ← Back to incidents
          </button>

          <div className="flex flex-wrap items-center gap-3.5">
            <h1
              className="font-extrabold tracking-tight"
              style={{ fontSize: '32px', lineHeight: 1.15, color: '#f8fafc' }}
            >
              {incident.serviceName}
            </h1>
            <StatusBadge status={incident.status} />
            <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Detected {detectedTime} · {incident.status === 'resolved' ? 'lasted' : 'lasting'} {getDurationLabel(incident.createdAt, incident.resolvedAt)}
            </span>
          </div>
        </div>

        {/* Two-Column Detail Grid matching Image 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.85fr_1fr] gap-6 items-start">
          {/* LEFT COLUMN */}
          <div className="flex flex-col gap-5">
            {/* AI-written Summary Card */}
            <div className="card-featured" style={{ padding: '24px 26px' }}>
              <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
                AI-written summary · the rules decided the cause, the AI only wrote this paragraph
              </p>

              <p className="text-[15px] sm:text-base leading-relaxed" style={{ color: '#f1f5f9' }}>
                {incident.aiSummary || incident.title || 'No summary available for this incident.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 mt-5">
                <button
                  type="button"
                  onClick={() => handleFeedback(true)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                  style={{
                    background: feedbackChoice === 'up' ? 'rgba(34, 197, 94, 0.2)' : '#232936',
                    border: feedbackChoice === 'up' ? '1px solid rgba(34, 197, 94, 0.45)' : '1px solid rgba(255,255,255,0.08)',
                    color: feedbackChoice === 'up' ? '#4ade80' : '#f1f5f9',
                  }}
                >
                  Accurate
                </button>
                <button
                  type="button"
                  onClick={() => handleFeedback(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                  style={{
                    background: feedbackChoice === 'down' ? 'rgba(242, 109, 109, 0.2)' : '#232936',
                    border: feedbackChoice === 'down' ? '1px solid rgba(242, 109, 109, 0.45)' : '1px solid rgba(255,255,255,0.08)',
                    color: feedbackChoice === 'down' ? '#f88383' : '#f1f5f9',
                  }}
                >
                  Wrong
                </button>
                {feedbackChoice && (
                  <span className="text-xs ml-1" style={{ color: 'var(--text-muted)' }}>
                    Feedback recorded
                  </span>
                )}
              </div>
            </div>

            {/* Evidence Card */}
            <EvidenceList
              evidence={incident.evidence || {}}
              confidence={incident.confidence}
              incidentCreatedAt={incident.createdAt}
            />

            {/* Postmortem if resolved */}
            {incident.postmortem && (
              <PostmortemDisplay
                postmortem={incident.postmortem}
                generatedAt={incident.postmortemGeneratedAt}
              />
            )}

            {/* Comments Card */}
            <div className="card-static" style={{ padding: '22px 26px' }}>
              <h2 className="text-[15px] font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
                Comments
              </h2>

              {comments.length > 0 && (
                <div className="space-y-4 mb-5">
                  {comments.map((c, i) => (
                    <div key={c.id || i} className="flex items-start gap-3.5 fade-in">
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                        style={{
                          background: '#222836',
                          color: '#f1f5f9',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                        }}
                      >
                        {(c.userName || c.userId || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {c.userName || 'Team Member'}
                          </span>
                          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            {c.createdAt
                              ? new Date(c.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
                              : 'just now'}
                          </span>
                        </div>
                        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                          {c.message}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Add Comment Input */}
              <form onSubmit={handleAddComment} className="relative">
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleAddComment(e)
                    }
                  }}
                  placeholder="Add a comment"
                  rows={2}
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-all resize-none"
                  style={{
                    background: '#191f2c',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    color: 'var(--text-primary)',
                    paddingRight: '88px',
                  }}
                />
                <button
                  type="submit"
                  disabled={submitting || !comment.trim()}
                  className="absolute right-2.5 bottom-2.5 btn btn-primary btn-sm"
                  style={{ opacity: submitting || !comment.trim() ? 0.45 : 1 }}
                >
                  {submitting ? 'Posting...' : 'Post'}
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="flex flex-col gap-5">
            {/* Confidence Card */}
            <ConfidenceBadge
              confidence={incident.confidence}
              score={evidenceCount}
              total={3}
              matchedRule={incident.matchedRule}
              size="lg"
            />

            {/* Status Segmented Card */}
            <div className="card-static" style={{ padding: '22px 24px' }}>
              <h3 className="text-[15px] font-semibold mb-3.5" style={{ color: 'var(--text-primary)' }}>
                Status
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {(['open', 'investigating', 'resolved'] as const).map((s) => {
                  const active = incident.status === s
                  const label = s === 'open' ? 'Open' : s === 'investigating' ? 'Investigating' : 'Resolved'
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleStatusChange(s)}
                      className="py-2.5 px-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer"
                      style={{
                        background: active ? 'var(--accent)' : '#1a202d',
                        color: active ? '#0b0e14' : '#cbd5e1',
                        border: active ? '1px solid var(--accent)' : '1px solid rgba(255, 255, 255, 0.08)',
                      }}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Similar Resolved Incidents Card */}
            <SimilarIncidentsPanel incidents={similar} />
          </div>
        </div>

        {/* Footer note */}
        <p className="text-center text-xs pt-2" style={{ color: 'var(--text-muted)' }}>
          {isPreview ? 'Sample data for design preview' : 'Rule-based correlation · RADIX'}
        </p>
      </div>
    </DashboardLayout>
  )
}
