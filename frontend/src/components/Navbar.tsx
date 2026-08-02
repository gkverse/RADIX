import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const navLinks = [
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/incidents', label: 'Incidents' },
  { path: '/team', label: 'Team' },
  { path: '/settings', label: 'Settings' },
  { path: '/status', label: 'Status' },
]

interface NavbarProps {
  variant?: 'landing' | 'app'
}

export function Navbar({ variant = 'app' }: NavbarProps) {
  const location = useLocation()
  const { token, logout } = useAuth()

  if (variant === 'landing') {
    return (
      <nav
        className="glass-navbar"
        style={{
          position: 'fixed',
          top: '24px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 50,
          borderRadius: '9999px',
          padding: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          minWidth: '620px',
        }}
      >
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 16px', marginRight: '8px', textDecoration: 'none' }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              border: '2px solid var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
          </div>
          <span style={{ fontWeight: 700, fontSize: '14px', letterSpacing: '0.05em', color: 'var(--text-primary)' }}>
            EIP<sup style={{ fontSize: '8px', marginLeft: '2px', opacity: 0.5 }}>®</sup>
          </span>
        </Link>

        {[
          { path: '/', label: 'Home' },
          { path: '/dashboard', label: 'Dashboard' },
          { path: '/status', label: 'Status' },
          { path: '/about', label: 'About' },
        ].map((link) => (
          <Link
            key={link.path}
            to={link.path}
            style={{
              padding: '6px 16px',
              borderRadius: '9999px',
              fontSize: '14px',
              fontWeight: 500,
              transition: 'all 200ms',
              textDecoration: 'none',
              background: location.pathname === link.path ? 'rgba(255,255,255,0.1)' : 'transparent',
              color: location.pathname === link.path ? 'white' : 'var(--text-secondary)',
            }}
          >
            {link.label}
          </Link>
        ))}

        <div style={{ flex: 1 }} />

        {token ? (
          <Link to="/dashboard" className="btn btn-primary btn-sm">
            Dashboard →
          </Link>
        ) : (
          <Link to="/login" className="btn btn-primary btn-sm">
            Get started
          </Link>
        )}
      </nav>
    )
  }

  return (
    <header
      className="glass-navbar"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      <div
        style={{
          maxWidth: '1400px',
          margin: '0 auto',
          padding: '10px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              border: '2px solid var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
          </div>
          <span style={{ fontWeight: 700, fontSize: '16px', color: 'var(--text-primary)' }}>
            EIP<sup style={{ fontSize: '8px', marginLeft: '2px', opacity: 0.5 }}>®</sup>
          </span>
        </Link>

        <nav
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: 'var(--bg-surface)',
            borderRadius: '9999px',
            padding: '4px 6px',
          }}
        >
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              style={{
                padding: '6px 16px',
                borderRadius: '9999px',
                fontSize: '14px',
                fontWeight: 500,
                transition: 'all 200ms',
                textDecoration: 'none',
                background: location.pathname.startsWith(link.path) ? 'rgba(255,255,255,0.1)' : 'transparent',
                color: location.pathname.startsWith(link.path) ? 'white' : 'var(--text-secondary)',
              }}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <button
          onClick={logout}
          className="btn btn-ghost btn-sm"
          style={{ color: 'var(--text-muted)' }}
        >
          Logout
        </button>
      </div>
    </header>
  )
}
