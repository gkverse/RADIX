import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

interface NavbarProps {
  variant?: 'landing' | 'app'
}

export function Navbar({ variant = 'landing' }: NavbarProps) {
  const location = useLocation()
  const { token } = useAuth()

  if (variant === 'landing') {
    return (
      <nav
        className="glass-navbar"
        style={{
          position: 'fixed',
          top: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 50,
          borderRadius: '9999px',
          padding: '8px 10px',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          width: 'min(92vw, 720px)',
        }}
      >
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '4px 12px',
            textDecoration: 'none',
          }}
        >
          <div
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '9px',
              background: 'var(--accent)',
              color: '#0b0e14',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
              fontSize: '15px',
            }}
          >
            R
          </div>
          <span style={{ fontWeight: 800, fontSize: '15px', letterSpacing: '0.02em', color: 'var(--text-primary)' }}>
            RADIX
          </span>
        </Link>

        <div className="hidden sm:flex items-center gap-1 ml-2">
          {[
            { path: '/', label: 'Home' },
            { path: '/dashboard', label: 'Dashboard' },
            { path: '/status', label: 'Status' },
          ].map((link) => (
            <Link
              key={link.path}
              to={link.path}
              style={{
                padding: '6px 14px',
                borderRadius: '9999px',
                fontSize: '14px',
                fontWeight: 500,
                transition: 'all 200ms',
                textDecoration: 'none',
                background: location.pathname === link.path ? 'rgba(255,255,255,0.09)' : 'transparent',
                color: location.pathname === link.path ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div style={{ flex: 1 }} />

        {token ? (
          <Link to="/dashboard" className="btn btn-primary btn-sm" style={{ borderRadius: '9999px' }}>
            Dashboard →
          </Link>
        ) : (
          <div className="flex items-center gap-2">
            <Link to="/login" className="btn btn-ghost btn-sm" style={{ borderRadius: '9999px' }}>
              Sign in
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm" style={{ borderRadius: '9999px' }}>
              Get started
            </Link>
          </div>
        )}
      </nav>
    )
  }

  return null
}
