import { useState, useEffect } from 'react'
import { DashboardLayout } from '../components/DashboardLayout'
import { api, projectsAPI } from '../lib/api'

interface Member {
  id: string
  userId: string
  name: string
  email: string
  role: 'owner' | 'member'
  invitedAt: string
}

export function TeamManagement() {
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviting, setInviting] = useState(false)
  const [inviteSuccess, setInviteSuccess] = useState('')
  const [inviteError, setInviteError] = useState('')
  const [projectId, setProjectId] = useState<string>('')

  useEffect(() => {
    const fetchData = async () => {
      try {
        const projRes = await projectsAPI.list()
        const proj = projRes.data[0]
        if (proj) {
          setProjectId(proj.id)
          const membersRes = await api.get(`/api/projects/${proj.id}/members`)
          setMembers(membersRes.data)
        }
      } catch {
        // Handle error
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteEmail.trim() || !projectId) return

    setInviting(true)
    setInviteSuccess('')
    setInviteError('')

    try {
      await api.post(`/api/projects/${projectId}/invite`, { email: inviteEmail })
      setInviteSuccess(`Invite sent to ${inviteEmail} — they'll receive an email.`)
      setInviteEmail('')
    } catch (err: any) {
      setInviteError(err.response?.data?.error || 'Failed to send invite')
    } finally {
      setInviting(false)
    }
  }

  const handleRemove = async (memberId: string) => {
    if (!projectId || !confirm('Remove this team member?')) return

    try {
      await api.delete(`/api/projects/${projectId}/members/${memberId}`)
      setMembers(members.filter((m) => m.id !== memberId))
    } catch {
      alert('Failed to remove member')
    }
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n.charAt(0))
      .join('')
      .toUpperCase()
      .substring(0, 2)
  }

  return (
    <DashboardLayout>
      <div className="max-w-2xl space-y-8 fade-in-up">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Team Management
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Invite team members and manage access
          </p>
        </div>

        {/* Invite Form */}
        <div className="card-static p-6">
          <div className="flex items-center gap-2 mb-4">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2">
              <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
              <circle cx="8.5" cy="7" r="4" />
              <line x1="20" y1="8" x2="20" y2="14" />
              <line x1="23" y1="11" x2="17" y2="11" />
            </svg>
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              Invite Member
            </h2>
          </div>

          <form onSubmit={handleInvite} className="flex gap-2">
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="input flex-1"
              placeholder="teammate@company.com"
              required
            />
            <button
              type="submit"
              disabled={inviting || !inviteEmail.trim()}
              className="btn btn-primary btn-sm"
              style={{ opacity: inviting ? 0.6 : 1 }}
            >
              {inviting ? 'Sending...' : 'Send Invite'}
            </button>
          </form>

          {inviteSuccess && (
            <div className="callout callout-success mt-3 p-3">
              <p className="text-xs" style={{ color: '#4ade80' }}>{inviteSuccess}</p>
            </div>
          )}
          {inviteError && (
            <div className="callout callout-danger mt-3 p-3">
              <p className="text-xs" style={{ color: '#f87171' }}>{inviteError}</p>
            </div>
          )}
        </div>

        {/* Members List */}
        <div>
          <p className="section-label">
            Team Members ({members.length})
          </p>

          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-16 w-full" />
              ))}
            </div>
          ) : members.length === 0 ? (
            <div className="card-static p-8 text-center">
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                No team members yet. Invite your first teammate above.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="card-static p-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                      style={{
                        background: member.role === 'owner' ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
                        color: member.role === 'owner' ? 'var(--accent)' : 'var(--text-secondary)',
                        border: `1px solid ${member.role === 'owner' ? 'var(--accent-border)' : 'var(--border-subtle)'}`,
                      }}
                    >
                      {getInitials(member.name)}
                    </div>
                    <div>
                      <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                        {member.name}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {member.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`badge ${member.role === 'owner' ? 'badge-high' : 'badge-none'}`}
                    >
                      {member.role}
                    </span>
                    {member.role !== 'owner' && (
                      <button
                        onClick={() => handleRemove(member.id)}
                        className="btn btn-ghost btn-sm text-xs"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}