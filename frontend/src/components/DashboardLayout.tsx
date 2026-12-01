import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { useAuth } from '../hooks/useAuth'

interface NotificationItem {
  id: string
  serviceName: string
  status: string
  time: string
}

interface DashboardLayoutProps {
  children: React.ReactNode
  projectName?: string
  searchQuery?: string
  onSearchChange?: (q: string) => void
  openIncidentsCount?: number
  recentNotifications?: NotificationItem[]
  showHeader?: boolean
}

export function DashboardLayout({
  children,
  projectName,
  searchQuery,
  onSearchChange,
  openIncidentsCount = 0,
  recentNotifications = [],
  showHeader = true,
}: DashboardLayoutProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [localSearch, setLocalSearch] = useState(searchQuery || '')
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const notifRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (searchQuery !== undefined) {
      setLocalSearch(searchQuery)
    }
  }, [searchQuery])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSearchInput = (value: string) => {
    setLocalSearch(value)
    if (onSearchChange) {
      onSearchChange(value)
    }
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!onSearchChange && localSearch.trim()) {
      navigate(`/incidents?q=${encodeURIComponent(localSearch.trim())}`)
    }
  }

  const displayName = user?.name || 'Garv'
  const displayInitial = displayName.charAt(0).toUpperCase()
  const subtitle = projectName && projectName !== 'Loading...'
    ? `Root cause, not just alerts · ${projectName}`
    : 'Root cause, not just alerts'

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--bg-base)' }}>
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 pb-16 md:pb-0">
        {showHeader && (
          <header
            className="w-full px-5 sm:px-8 pt-5 pb-3"
            style={{ maxWidth: '1520px', margin: '0 auto' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              {/* Brand Title */}
              <div className="min-w-0">
                <h1
                  className="font-extrabold tracking-tight"
                  style={{ fontSize: '24px', lineHeight: 1.1, color: '#f8fafc', letterSpacing: '-0.02em' }}
                >
                  RADIX
                </h1>
                <p className="text-xs sm:text-[13px] mt-1 truncate" style={{ color: 'var(--text-muted)' }}>
                  {subtitle}
                </p>
              </div>

              {/* Center Search Pill */}
              <form
                onSubmit={handleSearchSubmit}
                className="order-3 lg:order-2 w-full lg:w-auto lg:flex-1 lg:max-w-[460px]"
              >
                <div className="relative">
                  <input
                    type="text"
                    value={localSearch}
                    onChange={(e) => handleSearchInput(e.target.value)}
                    placeholder="Search incidents, services, commits"
                    className="w-full text-sm outline-none transition-all"
                    style={{
                      height: '44px',
                      borderRadius: '9999px',
                      paddingLeft: '20px',
                      paddingRight: '42px',
                      background: '#171c26',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  {localSearch ? (
                    <button
                      type="button"
                      onClick={() => handleSearchInput('')}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs cursor-pointer bg-transparent border-0"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      ✕
                    </button>
                  ) : (
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                  )}
                </div>
              </form>

              {/* Right Notifications & User Profile */}
              <div className="order-2 lg:order-3 flex items-center gap-4">
                {/* Notification Bell */}
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => setNotifOpen((o) => !o)}
                    aria-label="Notifications"
                    className="relative flex items-center justify-center rounded-full transition-colors hover:bg-white/10 cursor-pointer"
                    style={{
                      width: '42px',
                      height: '42px',
                      background: '#161b26',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      color: '#cbd5e1',
                    }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                      <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
                      <path d="M13.73 21a2 2 0 01-3.46 0" />
                    </svg>
                    {openIncidentsCount > 0 && (
                      <span
                        className="absolute top-1.5 right-2 rounded-full"
                        style={{
                          width: '9px',
                          height: '9px',
                          background: 'var(--accent)',
                          boxShadow: '0 0 0 2px #161b26',
                        }}
                      />
                    )}
                  </button>

                  {notifOpen && (
                    <div
                      className="absolute right-0 mt-2 w-80 rounded-2xl p-4 z-50 fade-in"
                      style={{
                        background: '#161b26',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        boxShadow: 'var(--shadow-lg)',
                      }}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                          Active Alerts
                        </span>
                        <span className="text-xs font-mono" style={{ color: 'var(--accent)' }}>
                          {openIncidentsCount} open
                        </span>
                      </div>
                      {recentNotifications.length > 0 ? (
                        <div className="space-y-2">
                          {recentNotifications.slice(0, 4).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setNotifOpen(false)
                                navigate(`/incidents/${item.id}`)
                              }}
                              className="w-full text-left p-2.5 rounded-xl transition-colors hover:bg-white/5 cursor-pointer border-0 bg-transparent"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                                  {item.serviceName}
                                </span>
                                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                  {item.time}
                                </span>
                              </div>
                              <p className="text-xs mt-0.5 capitalize" style={{ color: '#f88383' }}>
                                Status: {item.status}
                              </p>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs py-3 text-center" style={{ color: 'var(--text-muted)' }}>
                          No active alerts right now.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* User Profile */}
                <div className="relative" ref={profileRef}>
                  <button
                    type="button"
                    onClick={() => setProfileOpen((o) => !o)}
                    className="flex items-center gap-3 rounded-full pr-2 py-1 pl-1 transition-colors hover:bg-white/5 cursor-pointer border-0 bg-transparent text-left"
                  >
                    <div
                      className="flex items-center justify-center rounded-full font-bold text-sm shrink-0"
                      style={{
                        width: '40px',
                        height: '40px',
                        background: '#202736',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        color: '#f8fafc',
                      }}
                    >
                      {displayInitial}
                    </div>
                    <div className="hidden sm:block leading-tight">
                      <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {displayName}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Project owner
                      </p>
                    </div>
                  </button>

                  {profileOpen && (
                    <div
                      className="absolute right-0 mt-2 w-56 rounded-2xl p-2 z-50 fade-in"
                      style={{
                        background: '#161b26',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        boxShadow: 'var(--shadow-lg)',
                      }}
                    >
                      <div className="px-3 py-2 border-b border-white/5 mb-1">
                        <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                          {displayName}
                        </p>
                        {user?.email && (
                          <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                            {user.email}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false)
                          navigate('/settings')
                        }}
                        className="w-full text-left px-3 py-2 text-sm rounded-xl hover:bg-white/5 cursor-pointer bg-transparent border-0"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Project Settings
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false)
                          navigate('/status')
                        }}
                        className="w-full text-left px-3 py-2 text-sm rounded-xl hover:bg-white/5 cursor-pointer bg-transparent border-0"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Public Status Page
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false)
                          logout()
                          navigate('/login')
                        }}
                        className="w-full text-left px-3 py-2 text-sm rounded-xl hover:bg-red-500/10 cursor-pointer bg-transparent border-0"
                        style={{ color: '#f88383' }}
                      >
                        Sign out
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>
        )}

        <main
          className="flex-1 w-full px-5 sm:px-8 py-4"
          style={{ maxWidth: '1520px', margin: '0 auto' }}
        >
          {children}
        </main>
      </div>
    </div>
  )
}
