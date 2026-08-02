import { Link } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'

export function LandingPage() {
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-base)' }}>
      <Navbar variant="landing" />

      {/* ===== HERO SECTION ===== */}
      <section
        className="relative flex flex-col justify-center overflow-hidden"
        style={{ minHeight: '100vh', paddingLeft: '5vw', paddingRight: '5vw', paddingTop: '120px', paddingBottom: '80px' }}
      >
        {/* Background gradient */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `
              radial-gradient(ellipse 80% 50% at 50% 0%, rgba(232, 101, 26, 0.08) 0%, transparent 60%),
              radial-gradient(ellipse 60% 40% at 80% 50%, rgba(232, 101, 26, 0.04) 0%, transparent 50%)
            `,
          }}
        />

        {/* Decorative corner bracket */}
        <div
          className="absolute opacity-20"
          style={{ top: '20%', left: '5vw', width: '48px', height: '48px', borderLeft: '2px solid var(--accent)', borderTop: '2px solid var(--accent)' }}
        />

        <div style={{ maxWidth: '1280px', width: '100%', margin: '0 auto', position: 'relative', zIndex: 10 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '64px',
              alignItems: 'center',
            }}
          >
            {/* Left content */}
            <div className="fade-in-up">
              <h1
                style={{
                  fontSize: 'clamp(3rem, 8vw, 6rem)',
                  fontWeight: 900,
                  lineHeight: 0.9,
                  letterSpacing: '-0.04em',
                  color: 'var(--text-primary)',
                  marginBottom: '24px',
                }}
              >
                EIP<sup style={{ fontSize: '18px', opacity: 0.3, marginLeft: '4px' }}>®</sup>
              </h1>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '24px',
                  marginBottom: '32px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10px',
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase' as const,
                  color: 'var(--text-muted)',
                }}
              >
                ©2026 — Established since.
              </div>

              <p
                style={{
                  fontSize: '18px',
                  lineHeight: 1.7,
                  maxWidth: '480px',
                  marginBottom: '40px',
                  color: 'var(--text-secondary)',
                }}
              >
                An AI-powered incident correlation framework — root-cause analysis,
                metric anomaly detection, and explainable confidence scoring
                in one engineering workspace.
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <Link to="/dashboard" className="btn btn-primary btn-lg">
                  Open dashboard
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </Link>
                <Link to="/login" className="btn btn-secondary btn-lg">
                  Sign in
                </Link>
              </div>
            </div>

            {/* Right content — pipeline steps */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                gap: '12px',
                fontFamily: 'var(--font-mono)',
                fontSize: '14px',
                color: 'var(--text-muted)',
              }}
            >
              {[
                '01 Ingestion',
                '02 Anomaly detection',
                '03 Rule correlation',
                '04 AI summary',
              ].map((step, i) => (
                <div
                  key={step}
                  className="fade-in"
                  style={{ animationDelay: `${600 + i * 200}ms` }}
                >
                  <span style={{ color: 'var(--accent)' }}>{step.split(' ')[0]}</span>{' '}
                  {step.split(' ').slice(1).join(' ')}
                </div>
              ))}
            </div>
          </div>

          {/* Bottom labels — positioned below the grid, not overlapping */}
          <div
            style={{
              marginTop: '80px',
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              letterSpacing: '0.1em',
              lineHeight: 1.8,
              color: 'var(--text-muted)',
            }}
          >
            Security Research Lab · Incident Intelligence Unit · Real-time · WebSocket
          </div>
        </div>
      </section>

      {/* ===== PROJECT OVERVIEW ===== */}
      <section style={{ padding: '96px 5vw' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '64px',
              alignItems: 'start',
            }}
          >
            <div>
              <p className="section-label">Project Overview</p>
              <h2
                style={{
                  fontSize: '30px',
                  fontWeight: 700,
                  lineHeight: 1.2,
                  marginBottom: '24px',
                  color: 'var(--text-primary)',
                }}
              >
                Rule-based correlation, one analyst surface
              </h2>
              <p
                style={{
                  fontSize: '14px',
                  lineHeight: 1.8,
                  color: 'var(--text-secondary)',
                  maxWidth: '480px',
                }}
              >
                EIP unifies metric anomaly detection and log correlation behind a single dashboard.
                Engineers register their apps, the platform monitors every endpoint automatically,
                and the correlation engine turns raw signals into prioritised, explainable findings.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {[
                { value: '08', label: 'Correlation rules' },
                { value: '12+', label: 'Result surfaces' },
                { value: '09', label: 'Reusable components' },
                { value: 'REST', label: 'Backend coupling' },
              ].map((stat) => (
                <div key={stat.label} className="card-static" style={{ padding: '24px' }}>
                  <p style={{ fontSize: '28px', fontWeight: 700, marginBottom: '4px', color: 'var(--accent)' }}>
                    {stat.value}
                  </p>
                  <p
                    style={{
                      fontSize: '10px',
                      fontFamily: 'var(--font-mono)',
                      textTransform: 'uppercase' as const,
                      letterSpacing: '0.15em',
                      color: 'var(--text-muted)',
                    }}
                  >
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== KEY FEATURES ===== */}
      <section style={{ padding: '96px 5vw' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          <p className="section-label">Key Features</p>
          <h2
            style={{
              fontSize: '30px',
              fontWeight: 700,
              lineHeight: 1.2,
              marginBottom: '48px',
              color: 'var(--text-primary)',
            }}
          >
            Built for triage, not for demos
          </h2>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '16px',
            }}
          >
            {[
              {
                icon: (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                  </svg>
                ),
                title: 'Anomaly detection',
                desc: 'Statistical baseline with real standard deviation from rolling 30-reading windows. No hardcoded multipliers.',
                accent: false,
              },
              {
                icon: (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                ),
                title: 'Rule-based correlation',
                desc: '8 deterministic rules that match deployments, metric spikes, and log patterns. Honest, not "AI magic."',
                accent: true,
              },
              {
                icon: (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                ),
                title: 'Confidence & risk scoring',
                desc: 'Every prediction carries a calibrated confidence score and a derived risk level for triage ordering.',
                accent: false,
              },
              {
                icon: (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <line x1="18" y1="20" x2="18" y2="10" />
                    <line x1="12" y1="20" x2="12" y2="4" />
                    <line x1="6" y1="20" x2="6" y2="14" />
                  </svg>
                ),
                title: 'Visual analytics',
                desc: 'Distribution charts, summary statistics, and per-record tables make batch results readable at a glance.',
                accent: false,
              },
              {
                icon: (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0110 0v4" />
                  </svg>
                ),
                title: 'No data retention',
                desc: 'Events are processed in real-time via queues. The interface keeps nothing in local storage.',
                accent: false,
              },
              {
                icon: (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="2" y="3" width="20" height="14" rx="2" />
                    <line x1="8" y1="21" x2="16" y2="21" />
                    <line x1="12" y1="17" x2="12" y2="21" />
                  </svg>
                ),
                title: 'API-ready frontend',
                desc: 'All result surfaces are typed placeholders wired to a single integration point per detection page.',
                accent: false,
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="card-static"
                style={{
                  padding: '28px',
                  borderColor: feature.accent ? 'var(--accent-border)' : undefined,
                }}
              >
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '16px',
                    background: feature.accent ? 'var(--accent)' : 'var(--accent-subtle)',
                    color: feature.accent ? 'white' : 'var(--accent)',
                    border: feature.accent ? 'none' : '1px solid var(--accent-border)',
                  }}
                >
                  {feature.icon}
                </div>
                <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>
                  {feature.title}
                </h3>
                <p style={{ fontSize: '12px', lineHeight: 1.6, color: 'var(--text-muted)' }}>
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== TECHNOLOGY STACK ===== */}
      <section style={{ padding: '96px 5vw' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          <p className="section-label">Technology Stack</p>
          <h2
            style={{
              fontSize: '30px',
              fontWeight: 700,
              lineHeight: 1.2,
              marginBottom: '12px',
              color: 'var(--text-primary)',
            }}
          >
            Frontend today, FastAPI tomorrow
          </h2>
          <p
            style={{
              fontSize: '14px',
              marginBottom: '48px',
              color: 'var(--text-secondary)',
              maxWidth: '560px',
            }}
          >
            The interface is fully decoupled: swapping placeholder state for live responses touches a single handler per detection page.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
            {[
              {
                icon: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 00-3-3.87" />
                    <path d="M16 3.13a4 4 0 010 7.75" />
                  </svg>
                ),
                name: 'React + TypeScript',
                desc: 'Component-driven UI layer',
              },
              {
                icon: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="2" y="3" width="20" height="14" rx="2" />
                    <line x1="8" y1="21" x2="16" y2="21" />
                    <line x1="12" y1="17" x2="12" y2="21" />
                  </svg>
                ),
                name: 'Express + BullMQ',
                desc: 'Event queue & REST API',
              },
              {
                icon: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <ellipse cx="12" cy="5" rx="9" ry="3" />
                    <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
                    <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
                  </svg>
                ),
                name: 'PostgreSQL + Drizzle',
                desc: 'Type-safe DB queries',
              },
              {
                icon: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                  </svg>
                ),
                name: 'Claude AI',
                desc: 'English summaries only',
              },
            ].map((tech) => (
              <div key={tech.name} className="card-static" style={{ padding: '24px' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '12px',
                    background: 'var(--accent-subtle)',
                    color: 'var(--accent)',
                    border: '1px solid var(--accent-border)',
                  }}
                >
                  {tech.icon}
                </div>
                <p style={{ fontSize: '14px', fontWeight: 700, marginBottom: '4px', color: 'var(--text-primary)' }}>{tech.name}</p>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{tech.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== DETECTION MODULES ===== */}
      <section style={{ padding: '96px 5vw' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          <p className="section-label">Detection Modules</p>
          <h2
            style={{
              fontSize: '30px',
              fontWeight: 700,
              lineHeight: 1.2,
              marginBottom: '48px',
              color: 'var(--text-primary)',
            }}
          >
            Choose an engine to start
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            {/* Incident Detection */}
            <div className="card-static" style={{ padding: '36px' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '20px',
                  background: 'var(--accent-subtle)',
                  color: 'var(--accent)',
                  border: '1px solid var(--accent-border)',
                }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                </svg>
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
                Incident Detection
              </h3>
              <p style={{ fontSize: '14px', lineHeight: 1.7, marginBottom: '24px', color: 'var(--text-secondary)' }}>
                Monitor your services in real-time and classify anomalies into correlated incidents
                with attack distribution, risk scoring, and record-level output.
              </p>
              <Link to="/dashboard" className="btn btn-primary">
                Open dashboard
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </Link>
            </div>

            {/* Metric Analysis */}
            <div className="card-static" style={{ padding: '36px' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '20px',
                  background: 'var(--accent-subtle)',
                  color: 'var(--accent)',
                  border: '1px solid var(--accent-border)',
                }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <line x1="18" y1="20" x2="18" y2="10" />
                  <line x1="12" y1="20" x2="12" y2="4" />
                  <line x1="6" y1="20" x2="6" y2="14" />
                </svg>
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
                Metric Analysis
              </h3>
              <p style={{ fontSize: '14px', lineHeight: 1.7, marginBottom: '24px', color: 'var(--text-secondary)' }}>
                Upload extracted metrics and predict service health with confidence, severity,
                recommended containment steps, and per-sample results.
              </p>
              <Link to="/status" className="btn btn-primary">
                Open status page
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
