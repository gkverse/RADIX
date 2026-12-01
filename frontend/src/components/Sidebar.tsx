import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const sidebarLinks = [
  {
    path: '/dashboard',
    label: 'Dashboard',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    path: '/incidents',
    label: 'Incidents',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    ),
  },
  {
    path: '/services',
    label: 'Services',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 2 7 12 12 22 7 12 2" />
        <polyline points="2 12 12 17 22 12" />
        <polyline points="2 17 12 22 22 17" />
      </svg>
    ),
  },
  {
    path: '/team',
    label: 'Team',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    path: '/settings',
    label: 'Settings',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12" />
      </svg>
    ),
  },
]

export function Sidebar() {
  const location = useLocation()
  const { logout } = useAuth()

  return (
    <>
      {/* Desktop vertical icon rail */}
      <aside
        className="hidden md:flex flex-col items-center justify-between py-6 px-3 shrink-0 sticky top-0 h-screen"
        style={{
          width: '92px',
          background: '#0d111a',
          borderRight: '1px solid rgba(255, 255, 255, 0.06)',
        }}
      >
        <div className="flex flex-col items-center w-full gap-6">
          {/* Top Brand Squircle */}
          <Link
            to="/dashboard"
            title="RADIX Dashboard"
            className="flex items-center justify-center font-extrabold text-xl transition-transform hover:scale-105"
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              background: 'var(--accent)',
              color: '#0b0e14',
              boxShadow: '0 6px 20px rgba(255, 122, 26, 0.25)',
              textDecoration: 'none',
            }}
          >
            R
          </Link>

          {/* Navigation Items */}
          <nav className="flex flex-col items-center gap-2.5 w-full mt-1">
            {sidebarLinks.map((link) => {
              const isActive =
                location.pathname === link.path ||
                (link.path === '/incidents' && location.pathname.startsWith('/incidents/'))

              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className="flex flex-col items-center justify-center gap-1.5 transition-all"
                  style={{
                    width: '68px',
                    padding: '11px 6px',
                    borderRadius: '16px',
                    textDecoration: 'none',
                    background: isActive ? 'var(--accent)' : 'transparent',
                    color: isActive ? '#0b0e14' : '#64748b',
                    boxShadow: isActive ? '0 8px 24px rgba(255, 122, 26, 0.22)' : 'none',
                  }}
                >
                  <span className="flex items-center justify-center">{link.icon}</span>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: isActive ? 700 : 500,
                      letterSpacing: '0.01em',
                    }}
                  >
                    {link.label}
                  </span>
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Bottom quick actions */}
        <div className="flex flex-col items-center gap-3">
          <Link
            to="/status"
            title="Public Status Page"
            className="flex items-center justify-center w-10 h-10 rounded-xl transition-colors hover:bg-white/5"
            style={{ color: '#64748b' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20" />
              <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
            </svg>
          </Link>
          <button
            onClick={logout}
            title="Sign out"
            className="flex items-center justify-center w-10 h-10 rounded-xl transition-colors hover:bg-white/5 cursor-pointer border-0 bg-transparent"
            style={{ color: '#64748b' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </aside>

      {/* Mobile bottom bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around py-2 px-2"
        style={{
          background: 'rgba(13, 17, 26, 0.96)',
          backdropFilter: 'blur(16px)',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        {sidebarLinks.map((link) => {
          const isActive =
            location.pathname === link.path ||
            (link.path === '/incidents' && location.pathname.startsWith('/incidents/'))
          return (
            <Link
              key={link.path}
              to={link.path}
              className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl"
              style={{
                textDecoration: 'none',
                background: isActive ? 'var(--accent)' : 'transparent',
                color: isActive ? '#0b0e14' : '#64748b',
              }}
            >
              {link.icon}
              <span className="text-[10px] font-semibold">{link.label}</span>
            </Link>
          )
        })}
      </nav>
    </>
  )
}
