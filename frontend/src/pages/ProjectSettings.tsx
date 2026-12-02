import { useState, useEffect } from 'react'
import { DashboardLayout } from '../components/DashboardLayout'
import { CopyButton } from '../components/CopyButton'
import { ApiKeyModal } from '../components/ApiKeyModal'
import { projectsAPI } from '../lib/api'

export function ProjectSettings() {
  const [project, setProject] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [newProjectName, setNewProjectName] = useState('')
  const [repoName, setRepoName] = useState('')
  const [slackUrl, setSlackUrl] = useState('')
  const [saving, setSaving] = useState(false)
  const [newApiKey, setNewApiKey] = useState<string | null>(null)
  const [confirmRegen, setConfirmRegen] = useState(false)
  const [slackSaved, setSlackSaved] = useState(false)
  const [repoSaved, setRepoSaved] = useState(false)

  useEffect(() => {
    const fetchProject = async () => {
      try {
        const res = await projectsAPI.list()
        const proj = Array.isArray(res.data) ? res.data[0] : res.data?.projects?.[0]
        if (proj) {
          setProject(proj)
          setRepoName(proj.repoName || '')
        }
      } catch {
        // Handle error gracefully
      } finally {
        setLoading(false)
      }
    }
    fetchProject()
  }, [])

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newProjectName.trim()) return
    setSaving(true)
    try {
      const res = await projectsAPI.create(newProjectName.trim(), repoName.trim() || undefined)
      setProject(res.data.project)
      if (res.data.apiKey) setNewApiKey(res.data.apiKey)
      setNewProjectName('')
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to create project')
    } finally {
      setSaving(false)
    }
  }

  const handleRegenerate = async () => {
    if (!project) return
    try {
      const res = await projectsAPI.regenerateKey(project.id)
      setNewApiKey(res.data.apiKey)
      setConfirmRegen(false)
    } catch {
      alert('Failed to regenerate API key')
    }
  }

  const handleSaveRepo = async () => {
    if (!project) return
    setSaving(true)
    try {
      await projectsAPI.update(project.id, { repoName })
      setRepoSaved(true)
      setTimeout(() => setRepoSaved(false), 3000)
    } catch {
      alert('Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveSlack = async () => {
    if (!project || !slackUrl.trim()) return
    setSaving(true)
    try {
      await projectsAPI.saveSlackConfig(project.id, { webhookUrl: slackUrl.trim() })
      setSlackSaved(true)
      setTimeout(() => setSlackSaved(false), 3000)
    } catch {
      alert('Failed to save Slack config')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-40 w-full" />
          ))}
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout projectName={project?.name}>
      {newApiKey && <ApiKeyModal apiKey={newApiKey} onClose={() => setNewApiKey(null)} />}

      <div className="max-w-4xl space-y-6 fade-in-up">
        <div>
          <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Project Settings
          </h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Manage ingestion API keys, GitHub deploy webhooks, and Slack alerts
          </p>
        </div>

        {!project && (
          <div className="card-featured" style={{ padding: '24px 26px' }}>
            <h3 className="text-base font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
              Create your first project
            </h3>
            <p className="text-xs mb-4" style={{ color: 'var(--text-secondary)' }}>
              Create a project to generate an ingestion API key and start correlating incidents.
            </p>
            <form onSubmit={handleCreateProject} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="e.g. ecommerce-production"
                className="input flex-1"
                required
              />
              <button type="submit" disabled={saving} className="btn btn-primary">
                {saving ? 'Creating...' : 'Create Project'}
              </button>
            </form>
          </div>
        )}

        {/* API Key Section */}
        <div className="card-static" style={{ padding: '24px 26px' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              API Key
            </h3>
            <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
              SHA-256 hashed
            </span>
          </div>

          <div
            className="rounded-xl p-3.5 mb-3 font-mono text-sm flex items-center justify-between"
            style={{ background: '#0e121a', border: '1px solid rgba(255,255,255,0.07)' }}
          >
            <span style={{ color: 'var(--text-muted)' }}>eip_••••••••••••••••••••••••••••••••</span>
            <span className="text-xs" style={{ color: '#4ade80' }}>Active</span>
          </div>

          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Your API key is stored as a SHA-256 hash and cannot be retrieved. Regenerate to issue a new key.
          </p>

          {!confirmRegen ? (
            <button
              type="button"
              onClick={() => setConfirmRegen(true)}
              disabled={!project}
              className="btn btn-danger btn-sm"
            >
              Regenerate API Key
            </button>
          ) : (
            <div className="callout callout-danger p-4">
              <p className="text-xs mb-3" style={{ color: '#f88383' }}>
                This will invalidate your current key immediately. Update your middleware with the new key.
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={handleRegenerate} className="btn btn-danger btn-sm">
                  Yes, regenerate
                </button>
                <button type="button" onClick={() => setConfirmRegen(false)} className="btn btn-ghost btn-sm">
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Quick setup */}
          <div className="mt-5 pt-5 border-t border-white/[0.06]">
            <p className="text-xs font-mono mb-2" style={{ color: 'var(--text-muted)' }}>
              Quick middleware setup:
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <code
                className="flex-1 rounded-xl p-3 text-xs font-mono overflow-x-auto"
                style={{ background: '#0e121a', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.07)' }}
              >
                {`app.use(createRadixMiddleware({ apiKey: 'eip_...' }))`}
              </code>
              <CopyButton text={`app.use(createRadixMiddleware({ apiKey: 'eip_...' }))`} label="Copy" />
            </div>
          </div>
        </div>

        {/* GitHub Repo & Slack Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* GitHub Repo Section */}
          <div className="card-static" style={{ padding: '24px 26px' }}>
            <h3 className="text-[15px] font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
              GitHub Repository
            </h3>
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              Connect your repo to correlate deployment commits with spikes.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={repoName}
                onChange={(e) => setRepoName(e.target.value)}
                className="input flex-1"
                placeholder="owner/repo-name"
              />
              <button type="button" onClick={handleSaveRepo} disabled={saving || !project} className="btn btn-primary btn-sm">
                {repoSaved ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>

          {/* Slack Section */}
          <div className="card-static" style={{ padding: '24px 26px' }}>
            <h3 className="text-[15px] font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
              Slack Notifications
            </h3>
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              Send correlated root-cause incident alerts to Slack.
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                value={slackUrl}
                onChange={(e) => setSlackUrl(e.target.value)}
                className="input flex-1"
                placeholder="https://hooks.slack.com/services/..."
              />
              <button
                type="button"
                onClick={handleSaveSlack}
                disabled={saving || !slackUrl.trim() || !project}
                className="btn btn-primary btn-sm"
              >
                {slackSaved ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
