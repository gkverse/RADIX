import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { authAPI } from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import { ApiKeyModal } from '../components/ApiKeyModal'

export function RegisterPage() {
  const navigate = useNavigate()
  const { setSession } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [apiKey, setApiKey] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await authAPI.register(name, email, password)
      const { token, user, apiKey: key } = res.data
      setSession(token, user)

      if (key) {
        setApiKey(key)
      } else {
        navigate('/dashboard')
      }
    } catch (err: any) {
      if (err.response?.status === 429) {
        setError('Too many registration attempts. Try again in 1 hour.')
      } else if (!err.response) {
        setError('Cannot connect to the backend server at http://localhost:3001. Please start the backend server (npm run dev in backend/).')
      } else {
        setError(err.response?.data?.error || 'Registration failed')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{ background: 'var(--bg-base)' }}
    >
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse 50% 45% at 50% 30%, rgba(255, 122, 26, 0.08) 0%, transparent 70%)',
        }}
      />

      {apiKey && (
        <ApiKeyModal
          apiKey={apiKey}
          onClose={() => {
            setApiKey(null)
            navigate('/dashboard')
          }}
        />
      )}

      <div className="w-full max-w-md relative z-10 fade-in-up">
        <div className="flex items-center justify-center gap-3 mb-8">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-xl"
            style={{ background: 'var(--accent)', color: '#0b0e14' }}
          >
            R
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight block leading-none" style={{ color: 'var(--text-primary)' }}>
              RADIX
            </span>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Root cause, not just alerts
            </span>
          </div>
        </div>

        <div className="card-static p-8">
          <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
            Create an account
          </h1>
          <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
            Start monitoring your services in minutes
          </p>

          {error && (
            <div className="callout callout-danger mb-5 p-3">
              <p className="text-sm" style={{ color: '#f88383' }}>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Full Name
              </label>
              <input
                id="register-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input"
                placeholder="Garv Sharma"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Email
              </label>
              <input
                id="register-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder="you@company.com"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Password
              </label>
              <input
                id="register-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder="Minimum 6 characters"
                required
                minLength={6}
              />
            </div>

            <button
              id="register-submit"
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full mt-2"
              style={{ opacity: loading ? 0.6 : 1 }}
            >
              {loading ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-sm text-center" style={{ color: 'var(--text-muted)' }}>
            Already have an account?{' '}
            <Link to="/login" className="font-semibold hover:underline" style={{ color: 'var(--accent)' }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
