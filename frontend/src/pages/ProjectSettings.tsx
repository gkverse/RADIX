import { useState, useEffect } from 'react'
import { DashboardLayout } from '../components/DashboardLayout'
import { CopyButton } from '../components/CopyButton'
import { ApiKeyModal } from '../components/ApiKeyModal'
import { api, projectsAPI } from '../lib/api'

export function ProjectSettings() {
  const [project, setProject] = useState<any>(null)
  const [loading, setLoading] = useState(true)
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
        const proj = res.data[0]
        if (proj) {
          setProject(proj)
          setRepoName(proj.repoName || '')
        }
      } catch {
        // Handle error
      } finally {
        setLoading(false)
      }
    }
    fetchProject()
  }, [])

  const handleRegenerate = async () => {
    if (!project) return
    try {
      const res = await api.post(`/api/projects/${project.id}/regenerate-key`)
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
      await api.patch(`/api/projects/${project.id}`, { repoName })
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
      await api.post(`/api/projects/${project.id}/slack-config`, { webhookUrl: slackUrl })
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
        <div className="max-w-2xl space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-40 w-full" />
          ))}
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout projectName={project?.name}>
      {/* API Key Modal */}
      {newApiKey && (
        <ApiKeyModal apiKey={newApiKey} onClose={() => setNewApiKey(null)} />
      )}

      <div className="max-w-2xl space-y-8 fade-in-up">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Project Settings
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Manage API keys, GitHub integration, and notifications
          </p>
        </div>

        {/* API Key Section */}
        <div className="card-static p-6">
          <div className="flex items-center gap-2 mb-4">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0110 0v4" />
            </svg>
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              API Key
            </h2>
          </div>

          <div
            className="rounded-lg p-3 mb-4 font-mono text-sm flex items-center justify-between"
            style={{ background: 'var(--bg-base)', border: '1px solid var(--border-subtle)' }}
          >
            <span style={{ color: 'var(--text-muted)' }}>••••••••••••••••••••••••••••••••</span>
            <span className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>SHA-256 hashed</span>
          </div>

          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Your API key is stored as a SHA-256 hash. It cannot be retrieved. Regenerate to get a new key.
          </p>

          {!confirmRegen ? (
            <button onClick={() => setConfirmRegen(true)} className="btn btn-danger btn-sm">
              Regenerate API Key
            </button>
          ) : (
            <div className="callout callout-danger p-4">
              <p className="text-xs mb-3" style={{ color: '#f87171' }}>
                ⚠️ This will invalidate your current key immediately. Your middleware will stop working until you update the key.
              </p>
              <div className="flex gap-2">
                <button onClick={handleRegenerate} className="btn btn-danger btn-sm">
                  Yes, regenerate
                </button>
                <button onClick={() => setConfirmRegen(false)} className="btn btn-ghost btn-sm">
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Quick setup */}
          <div className="mt-5 pt-5 border-t border-[var(--border-subtle)]">
            <p className="text-xs font-mono mb-2" style={{ color: 'var(--text-muted)' }}>
              Quick setup snippet:
            </p>
            <div className="flex items-center gap-2">
              <code
                className="flex-1 rounded-lg p-2.5 text-xs font-mono overflow-x-auto"
                style={{ background: 'var(--bg-base)', color: 'var(--text-secondary)', border: '1px solid var(--border-subtle)' }}
              >
                {`app.use(createEIPMiddleware({ apiKey: 'eip_...' }))`}
              </code>
              <CopyButton text={`app.use(createEIPMiddleware({ apiKey: 'eip_...' }))`} label="Copy" />
            </div>
          </div>
        </div>

        {/* GitHub Repo Section */}
        <div className="card-static p-6">
          <div className="flex items-center gap-2 mb-4">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2">
              <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 00-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0020 4.77 5.07 5.07 0 0019.91 1S18.73.65 16 2.48a13.38 13.38 0 00-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 005 4.77a5.44 5.44 0 00-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 009 18.13V22" />
            </svg>
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              GitHub Repository
            </h2>
          </div>
          <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
            Connect your GitHub repo to receive deployment webhooks.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={repoName}
              onChange={(e) => setRepoName(e.target.value)}
              className="input flex-1"
              placeholder="owner/repo-name"
            />
            <button onClick={handleSaveRepo} disabled={saving} className="btn btn-primary btn-sm">
              {repoSaved ? '✓ Saved' : 'Save'}
            </button>
          </div>
        </div>

        {/* Slack Section */}
        <div className="card-static p-6">
          <div className="flex items-center gap-2 mb-4">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2">
              <path d="M14.5 10c-.83 0-1.5-.67-1.5-1.5v-5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5z" />
              <path d="M20.5 10H19V8.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
              <path d="M9.5 14c.83 0 1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5S8 21.33 8 20.5v-5c0-.83.67-1.5 1.5-1.5z" />
              <path d="M3.5 14H5v1.5c0 .83-.67 1.5-1.5 1.5S2 16.33 2 15.5 2.67 14 3.5 14z" />
              <path d="M14 14.5c0-.83.67-1.5 1.5-1.5h5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5h-5c-.83 0-1.5-.67-1.5-1.5z" />
              <path d="M15.5 19H14v1.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5-.67-1.5-1.5-1.5z" />
              <path d="M10 9.5C10 8.67 9.33 8 8.5 8h-5C2.67 8 2 8.67 2 9.5S2.67 11 3.5 11h5c.83 0 1.5-.67 1.5-1.5z" />
              <path d="M8.5 5H10V3.5C10 2.67 9.33 2 8.5 2S7 2.67 7 3.5 7.67 5 8.5 5z" />
            </svg>
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              Slack Notifications
            </h2>
          </div>
          <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
            Get incident alerts delivered to your Slack channel.
          </p>
          <div className="flex gap-2">
            <input
              type="password"
              value={slackUrl}
              onChange={(e) => setSlackUrl(e.target.value)}
              className="input flex-1"
              placeholder="https://hooks.slack.com/services/..."
            />
            <button onClick={handleSaveSlack} disabled={saving || !slackUrl.trim()} className="btn btn-primary btn-sm">
              {slackSaved ? '✓ Saved' : 'Test & Save'}
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}