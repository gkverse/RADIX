import { Navbar } from './Navbar'
import { Sidebar } from './Sidebar'

interface DashboardLayoutProps {
  children: React.ReactNode
  projectName?: string
}

export function DashboardLayout({ children, projectName }: DashboardLayoutProps) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)' }}>
      <Navbar variant="app" />
      <div style={{ display: 'flex' }}>
        <Sidebar projectName={projectName} />
        <main
          style={{
            flex: 1,
            padding: '32px',
            overflowY: 'auto',
            minHeight: 'calc(100vh - 52px)',
          }}
        >
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
