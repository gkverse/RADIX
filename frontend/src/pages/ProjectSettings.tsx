import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export function ProjectSettings() {
  const navigate = useNavigate()
  const [projectName, setProjectName] = useState('My Project')
  const [repoName, setRepoName] = useState('my-repo')
  const [apiKey, setApiKey] = useState('sk-1234567890abcdef')
  const [slackWebhook, setSlackWebhook] = useState('https://hooks.slack.com/...')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const handleSave = async () => {
    setSaving(true)
    try {
      // Mock API call
      await new Promise((resolve) => setTimeout(resolve, 1000))
      setMessage('✅ Settings saved successfully!')
      setTimeout(() => setMessage(''), 3000)
    } catch (err) {
      setMessage('❌ Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  const handleRegenerateApiKey = () => {
    const newKey = 'sk-' + Math.random().toString(36).substring(2, 21)
    setApiKey(newKey)
    setMessage('🔑 API key regenerated')
    setTimeout(() => setMessage(''), 3000)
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
          <h1 className="text-2xl font-bold">Project Settings</h1>
          <div className="w-20"></div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        {/* Success Message */}
        {message && (
          <div className="bg-green-900 border-l-4 border-green-400 p-4 rounded-r-lg text-green-100 fade-in">
            {message}
          </div>
        )}

        {/* Section 1: Project Info */}
        <section className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-6">Project Information</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Project Name</label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full bg-dark-900 border border-dark-100 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Repository Name</label>
                <input
                  type="text"
                  value={repoName}
                  onChange={(e) => setRepoName(e.target.value)}
                  className="w-full bg-dark-900 border border-dark-100 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: API Key */}
        <section className="bg-blue-900 border-l-4 border-blue-400 p-6 rounded-r-lg space-y-4">
          <h2 className="text-xl font-bold">API Key</h2>
          <div>
            <label className="block text-sm font-medium mb-2">Your API Key</label>
            <div className="flex gap-2">
              <input
                type="password"
                value={apiKey}
                readOnly
                className="flex-1 bg-blue-800 border border-blue-600 rounded px-3 py-2 text-white font-mono text-sm"
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(apiKey)
                  setMessage('📋 Copied to clipboard!')
                  setTimeout(() => setMessage(''), 2000)
                }}
                className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded font-medium"
              >
                Copy
              </button>
            </div>
          </div>
          <button
            onClick={handleRegenerateApiKey}
            className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded font-medium text-sm"
          >
            🔄 Regenerate API Key
          </button>
        </section>

        {/* Section 3: Slack Integration */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Slack Integration</h2>
          <div>
            <label className="block text-sm font-medium mb-2">Slack Webhook URL</label>
            <input
              type="text"
              value={slackWebhook}
              onChange={(e) => setSlackWebhook(e.target.value)}
              placeholder="https://hooks.slack.com/services/..."
              className="w-full bg-dark-900 border border-dark-100 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            />
            <p className="text-sm text-gray-400 mt-2">
              Get your webhook URL from Slack app settings
            </p>
          </div>
          <button className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded font-medium">
            🧪 Test Webhook
          </button>
        </section>

        {/* Section 4: Danger Zone */}
        <section className="bg-red-900 border-l-4 border-red-400 p-6 rounded-r-lg space-y-4">
          <h2 className="text-xl font-bold">Danger Zone</h2>
          <p className="text-red-100">
            These actions cannot be undone. Proceed with caution.
          </p>
          <button className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded font-medium text-sm">
            🗑️ Delete Project
          </button>
        </section>

        {/* Save Button */}
        <div className="flex gap-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 px-6 py-2 rounded font-medium transition-colors"
          >
            {saving ? '💾 Saving...' : '💾 Save Settings'}
          </button>
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-dark-900 hover:bg-dark-800 px-6 py-2 rounded font-medium text-gray-400 transition-colors"
          >
            Cancel
          </button>
        </div>
      </main>
    </div>
  )
}