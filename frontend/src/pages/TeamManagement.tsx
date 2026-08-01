import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

interface TeamMember {
  id: string
  name: string
  email: string
  role: 'admin' | 'member' | 'viewer'
  joinedAt: string
}

export function TeamManagement() {
  const navigate = useNavigate()
  const [members, setMembers] = useState<TeamMember[]>([
    {
      id: '1',
      name: 'You',
      email: 'you@example.com',
      role: 'admin',
      joinedAt: '2026-01-15',
    },
    {
      id: '2',
      name: 'John Doe',
      email: 'john@example.com',
      role: 'member',
      joinedAt: '2026-02-20',
    },
    {
      id: '3',
      name: 'Jane Smith',
      email: 'jane@example.com',
      role: 'member',
      joinedAt: '2026-03-10',
    },
  ])

  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'member' | 'viewer'>('member')
  const [inviting, setInviting] = useState(false)
  const [message, setMessage] = useState('')

  const handleInvite = async () => {
    if (!inviteEmail) return

    setInviting(true)
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      setMessage('✅ Invitation sent!')
      setInviteEmail('')
      setInviteRole('member')
      setTimeout(() => setMessage(''), 3000)
    } catch (err) {
      setMessage('❌ Failed to send invitation')
    } finally {
      setInviting(false)
    }
  }

  const handleRemoveMember = (id: string) => {
    setMembers(members.filter((m) => m.id !== id))
    setMessage('👋 Member removed')
    setTimeout(() => setMessage(''), 2000)
  }

  const handleChangeRole = (id: string, newRole: 'admin' | 'member' | 'viewer') => {
    setMembers(
      members.map((m) =>
        m.id === id ? { ...m, role: newRole } : m
      )
    )
    setMessage('🔄 Role updated')
    setTimeout(() => setMessage(''), 2000)
  }

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-purple-900 text-purple-200'
      case 'member':
        return 'bg-blue-900 text-blue-200'
      case 'viewer':
        return 'bg-gray-900 text-gray-200'
      default:
        return 'bg-dark-900 text-gray-400'
    }
  }

  return (
    <div className="min-h-screen bg-dark-950">
      {/* Header */}
      <header className="border-b border-dark-100 bg-dark-900 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 py-4 flex justify-between items-center">
          <button
            onClick={() => navigate('/dashboard')}
            className="text-gray-400 hover:text-white transition-colors"
          >
            ← Back
          </button>
          <h1 className="text-2xl font-bold">Team Management</h1>
          <div className="w-20"></div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-8 space-y-8">
        {/* Success Message */}
        {message && (
          <div className="bg-green-900 border-l-4 border-green-400 p-4 rounded-r-lg text-green-100 fade-in">
            {message}
          </div>
        )}

        {/* Invite Section */}
        <section className="bg-blue-900 border-l-4 border-blue-400 p-6 rounded-r-lg space-y-4">
          <h2 className="text-xl font-bold">Invite Team Member</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="user@example.com"
                className="bg-blue-800 border border-blue-600 rounded px-3 py-2 text-white placeholder-blue-300"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as 'member' | 'viewer')}
                className="bg-blue-800 border border-blue-600 rounded px-3 py-2 text-white"
              >
                <option value="member">Member</option>
                <option value="viewer">Viewer</option>
              </select>
              <button
                onClick={handleInvite}
                disabled={inviting || !inviteEmail}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 px-4 py-2 rounded font-medium"
              >
                {inviting ? '📤 Sending...' : '📧 Send Invite'}
              </button>
            </div>
            <p className="text-sm text-blue-100">
              They'll receive an email to join the project
            </p>
          </div>
        </section>

        {/* Team Members */}
        <section>
          <h2 className="text-2xl font-bold mb-6">Team Members ({members.length})</h2>
          <div className="space-y-3">
            {members.map((member) => (
              <div key={member.id} className="card">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-600 flex items-center justify-center font-bold text-white">
                        {member.name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="font-semibold">{member.name}</h3>
                        <p className="text-sm text-gray-400">{member.email}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <select
                      value={member.role}
                      onChange={(e) =>
                        handleChangeRole(member.id, e.target.value as any)
                      }
                      className={`bg-dark-900 border border-dark-100 rounded px-3 py-1 text-sm font-medium ${getRoleBadgeColor(
                        member.role
                      )}`}
                    >
                      <option value="admin">Admin</option>
                      <option value="member">Member</option>
                      <option value="viewer">Viewer</option>
                    </select>

                    {member.id !== '1' && (
                      <button
                        onClick={() => handleRemoveMember(member.id)}
                        className="text-red-400 hover:text-red-300 transition-colors"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs text-gray-500 mt-3">
                  Joined {new Date(member.joinedAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Role Descriptions */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Role Permissions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="card">
              <h3 className="font-semibold mb-2 text-purple-400">Admin</h3>
              <ul className="text-sm text-gray-400 space-y-1">
                <li>✅ Full project access</li>
                <li>✅ Manage team</li>
                <li>✅ Configure settings</li>
                <li>✅ Delete project</li>
              </ul>
            </div>

            <div className="card">
              <h3 className="font-semibold mb-2 text-blue-400">Member</h3>
              <ul className="text-sm text-gray-400 space-y-1">
                <li>✅ View incidents</li>
                <li>✅ Add comments</li>
                <li>✅ Update status</li>
                <li>❌ Manage team</li>
              </ul>
            </div>

            <div className="card">
              <h3 className="font-semibold mb-2 text-gray-400">Viewer</h3>
              <ul className="text-sm text-gray-400 space-y-1">
                <li>✅ View incidents</li>
                <li>✅ View metrics</li>
                <li>❌ Edit incidents</li>
                <li>❌ Manage team</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Back Button */}
        <button
          onClick={() => navigate('/dashboard')}
          className="bg-dark-900 hover:bg-dark-800 px-6 py-2 rounded font-medium text-gray-400 transition-colors"
        >
          ← Back to Dashboard
        </button>
      </main>
    </div>
  )
}