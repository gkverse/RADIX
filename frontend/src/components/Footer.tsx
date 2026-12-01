import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <footer style={{ borderTop: '1px solid var(--border-subtle)', background: 'var(--bg-surface)' }}>
      <div style={{ maxWidth: '1320px', margin: '0 auto', padding: '56px 5vw' }}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  background: 'var(--accent)',
                  color: '#0b0e14',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 900,
                }}
              >
                R
              </div>
              <span style={{ fontWeight: 800, fontSize: '16px', color: 'var(--text-primary)' }}>
                RADIX
              </span>
            </div>
            <p style={{ fontSize: '14px', lineHeight: 1.7, color: 'var(--text-secondary)', maxWidth: '320px' }}>
              Root cause, not just alerts. Deterministic rule-based incident correlation with
              clear human-readable summaries for engineering teams.
            </p>
          </div>

          {/* Navigate */}
          <div>
            <h3
              style={{
                fontSize: '11px',
                fontFamily: 'var(--font-mono)',
                textTransform: 'uppercase',
                letterSpacing: '0.18em',
                marginBottom: '18px',
                color: 'var(--text-muted)',
              }}
            >
              Navigate
            </h3>
            <ul className="list-none flex flex-col gap-2.5">
              {[
                { to: '/', label: 'Home' },
                { to: '/dashboard', label: 'Dashboard' },
                { to: '/incidents', label: 'Incidents' },
                { to: '/status', label: 'Status Page' },
                { to: '/settings', label: 'Settings' },
              ].map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm transition-colors hover:text-white"
                    style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3
              style={{
                fontSize: '11px',
                fontFamily: 'var(--font-mono)',
                textTransform: 'uppercase',
                letterSpacing: '0.18em',
                marginBottom: '18px',
                color: 'var(--text-muted)',
              }}
            >
              Platform
            </h3>
            <ul className="list-none flex flex-col gap-2.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
              <li>Rule-based correlation engine</li>
              <li>Real-time WebSocket telemetry</li>
              <li>team@radix-eip.dev</li>
            </ul>
          </div>
        </div>

        <div
          className="mt-10 pt-6 flex flex-wrap items-center justify-between gap-4"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            © 2026 RADIX · Engineering Intelligence Platform.
          </p>
          <p style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
            Rule-based correlation, not ML
          </p>
        </div>
      </div>
    </footer>
  )
}
