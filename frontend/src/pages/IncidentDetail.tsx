import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { incidentsAPI } from '../lib/api'
import { useSocket } from '../hooks/useSocket'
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

    if (id) fetchIncident()
  }, [id])

  // Listen for real-time comments
  useEffect(() => {
    if (!socket || !id) return

    socket.on('comment:new', (data) => {
      if (data.incidentId === id) {
        setComments((prev) => [...prev, data])
      }
    })

    return () => {
      socket.off('comment:new')
    }
  }, [socket, id])

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!comment.trim() || !id) return

    setSubmitting(true)
    try {
      await incidentsAPI.addComment(id, comment)
      setComment('')
      // Comment will be added via Socket.io listener
    } catch (err: any) {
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
    } catch (err: any) {
      alert('Failed to update status')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-950">
        <header className="border-b border-dark-100 bg-dark-900 sticky top-0 z-50">
          <div className="max-w-4xl mx-auto px-6 py-4">
            <div className="skeleton h-8 w-1/3"></div>
          </div>
        </header>
        <main className="max-w-4xl mx-auto px-6 py-8">
          <LoadingSkeleton type="text" count={5} />
        </main>
      </div>
    )
  }

  if (error || !incident) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center text-white">
        <div className="text-center card">
          <h1 className="text-2xl font-bold mb-4">Error</h1>
          <p className="text-gray-400 mb-4">{error || 'Incident not found'}</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark-950">
      {/* Header */}
      <header className="border-b border-dark-100 bg-dark-900 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-6 py-4 flex justify-between items-center">
          <button
            onClick={() => navigate('/dashboard')}
            className="text-gray-400 hover:text-white transition-colors"
          >
            ← Back
          </button>
          <h1 className="text-2xl font-bold">{incident.serviceName}</h1>
          <span
            className={`px-3 py-1 rounded text-sm font-medium ${
              incident.status === 'open'
                ? 'bg-red-900 text-red-200'
                : incident.status === 'investigating'
                ? 'bg-blue-900 text-blue-200'
                : 'bg-green-900 text-green-200'
            }`}
          >
            {incident.status.toUpperCase()}
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        {/* Section 1: AI Summary */}
        <section className="bg-blue-900 border-l-4 border-blue-400 p-6 rounded-r-lg">
          <h2 className="text-sm font-semibold text-blue-200 mb-2">AI-Generated Summary</h2>
          <p className="text-white mb-4">
            {incident.aiSummary || 'No summary available'}
          </p>
          <div className="flex gap-2">
            <button className="text-blue-200 hover:text-blue-100 transition-colors">
              👍 Accurate
            </button>
            <button className="text-blue-200 hover:text-blue-100 transition-colors">
              👎 Inaccurate
            </button>
          </div>
        </section>

        {/* Section 2: Evidence List */}
        {incident.evidence && (
          <section>
            <h2 className="text-xl font-bold mb-4">Evidence</h2>
            <div className="space-y-3">
              {incident.evidence.recentDeploy && (
                <div className="card">
                  <div className="flex gap-3">
                    <span className="text-xl">🚀</span>
                    <div>
                      <p className="font-semibold">Recent Deployment</p>
                      <p className="text-sm text-gray-400">
                        {incident.evidence.recentDeploy.deployedBy} deployed changes
                      </p>
                    </div>
                  </div>
                </div>
              )}
              {incident.evidence.metricAnomaly && (
                <div className="card">
                  <div className="flex gap-3">
                    <span className="text-xl">📈</span>
                    <div>
                      <p className="font-semibold">Metric Anomaly</p>
                      <p className="text-sm text-gray-400">
                        {incident.evidence.metricAnomaly.metric} spike detected
                      </p>
                    </div>
                  </div>
                </div>
              )}
              {incident.evidence.matchedLog && (
                <div className="card">
                  <div className="flex gap-3">
                    <span className="text-xl">📋</span>
                    <div>
                      <p className="font-semibold">Log Match</p>
                      <p className="text-sm text-gray-400">
                        {incident.evidence.matchedLog}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Section 3: Status Change */}
        <section>
          <h2 className="text-xl font-bold mb-4">Status</h2>
          <div className="flex gap-2">
            <button
              onClick={() => handleStatusChange('open')}
              className={`px-4 py-2 rounded font-medium transition-all ${
                incident.status === 'open'
                  ? 'bg-red-600 text-white'
                  : 'bg-dark-900 text-gray-400 hover:bg-dark-800'
              }`}
            >
              Open
            </button>
            <button
              onClick={() => handleStatusChange('investigating')}
              className={`px-4 py-2 rounded font-medium transition-all ${
                incident.status === 'investigating'
                  ? 'bg-blue-600 text-white'
                  : 'bg-dark-900 text-gray-400 hover:bg-dark-800'
              }`}
            >
              Investigating
            </button>
            <button
              onClick={() => handleStatusChange('resolved')}
              className={`px-4 py-2 rounded font-medium transition-all ${
                incident.status === 'resolved'
                  ? 'bg-green-600 text-white'
                  : 'bg-dark-900 text-gray-400 hover:bg-dark-800'
              }`}
            >
              Resolved
            </button>
          </div>
        </section>

        {/* Section 4: Postmortem */}
        {incident.postmortem && (
          <section className="bg-teal-900 border-l-4 border-teal-400 p-6 rounded-r-lg">
            <h2 className="text-sm font-semibold text-teal-200 mb-2">📋 Auto-Generated Postmortem</h2>
            <p className="text-white text-sm whitespace-pre-wrap">
              {incident.postmortem}
            </p>
          </section>
        )}

        {/* Section 5: Comments (Real-time) */}
        <section>
          <h2 className="text-xl font-bold mb-4">Comments</h2>
          <div className="space-y-4">
            {comments.length === 0 ? (
              <p className="text-gray-400 text-center py-4">No comments yet</p>
            ) : (
              comments.map((c, i) => (
                <div key={i} className="card fade-in">
                  <p className="text-sm text-gray-400 mb-1">Just now</p>
                  <p className="text-white">{c.message}</p>
                </div>
              ))
            )}

            <form onSubmit={handleAddComment} className="space-y-3 mt-6">
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment..."
                className="w-full bg-dark-900 border border-dark-100 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                rows={3}
              />
              <button
                type="submit"
                disabled={submitting || !comment.trim()}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 px-4 py-2 rounded font-medium text-white transition-colors"
              >
                {submitting ? 'Posting...' : 'Post Comment'}
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  )
}