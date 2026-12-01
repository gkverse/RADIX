import { useState, useEffect } from 'react'
import { DashboardLayout } from '../components/DashboardLayout'
import { projectsAPI } from '../lib/api'

interface Member {
  membershipId?: string
  id?: string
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
  const [projectName, setProjectName] = useState<string>('')

  useEffect(() => {
    const fetchData = async () => {
      try {
        const projRes = await projectsAPI.list()
        const proj = Array.isArray(projRes.data) ? projRes.data[0] : projRes.data?.projects?.[0]
        if (proj) {
          setProjectId(proj.id)
          setProjectName(proj.name)
          const membersRes = await projectsAPI.members(proj.id)
          const list = Array.isArray(membersRes.data) ? membersRes.data : membersRes.data?.members || []
          setMembers(list)
        }
      } catch {
        // Handle error gracefully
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
      const res = await projectsAPI.invite(projectId, inviteEmail.trim())
      setInviteSuccess(res.data?.message || `Invite sent to ${inviteEmail}`)
      if (res.data?.member) {
        setMembers((prev) => [...prev, res.data.member])
      }
      setInviteEmail('')
    } catch (err: any) {
      setInviteError(err.response?.data?.error || 'Failed to send invite')
    } finally {
      setInviting(false)
    }
  }

  const handleRemove = async (member: Member) => {
    const targetId = member.userId || member.id
    if (!projectId || !targetId || !confirm(`Remove ${member.name} from the project?`)) return

    try {
      await projectsAPI.removeMember(projectId, targetId)
      setMembers((prev) => prev.filter((m) => (m.userId || m.id) !== targetId))
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to remove member')
    }
  }

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((n) => n.charAt(0))
      .join('')
      .toUpperCase()
      .substring(0, 2)

  return (
    <DashboardLayout projectName={projectName}>
      <div className="max-w-4xl space-y-6 fade-in-up">
        <div>
          <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Team Management
          </h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Invite engineering teammates and manage project access
          </p>
        </div>

        {/* Invite Card */}
        <div className="card-static" style={{ padding: '24px 26px' }}>
          <h3 className="text-[15px] font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
            Invite Member
          </h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Teammates receive an email invitation and immediate access to incidents and comments.
          </p>

          <form onSubmit={handleInvite} className="flex flex-col sm:flex-row gap-3">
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
              disabled={inviting || !inviteEmail.trim() || !projectId}
              className="btn btn-primary"
              style={{ opacity: inviting || !projectId ? 0.55 : 1 }}
            >
              {inviting ? 'Sending...' : 'Send Invite'}
            </button>
          </form>

          {inviteSuccess && (
            <div className="callout callout-success mt-4 p-3">
              <p className="text-xs" style={{ color: '#4ade80' }}>{inviteSuccess}</p>
            </div>
          )}
          {inviteError && (
            <div className="callout callout-danger mt-4 p-3">
              <p className="text-xs" style={{ color: '#f88383' }}>{inviteError}</p>
            </div>
          )}
        </div>

        {/* Members Card */}
        <div className="card-static" style={{ padding: '24px 26px' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              Team Members
            </h3>
            <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
              {members.length} total
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-16 w-full" />
              ))}
            </div>
          ) : members.length === 0 ? (
            <p className="text-sm py-6 text-center" style={{ color: 'var(--text-muted)' }}>
              {projectId
                ? 'No team members yet. Invite your first teammate above.'
                : 'Create a project in Settings first to invite team members.'}
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {members.map((member) => (
                <div
                  key={member.userId || member.id}
                  className="py-4 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                      style={{
                        background: member.role === 'owner' ? 'var(--accent-subtle)' : '#1e2533',
                        color: member.role === 'owner' ? 'var(--accent)' : 'var(--text-primary)',
                        border: `1px solid ${member.role === 'owner' ? 'var(--accent-border)' : 'rgba(255,255,255,0.08)'}`,
                      }}
                    >
                      {getInitials(member.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                        {member.name}
                      </p>
                      <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                        {member.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`badge ${member.role === 'owner' ? 'badge-high' : 'badge-none'}`}>
                      {member.role}
                    </span>
                    {member.role !== 'owner' && (
                      <button
                        type="button"
                        onClick={() => handleRemove(member)}
                        className="btn btn-ghost btn-sm text-xs"
                        style={{ color: '#f88383' }}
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
