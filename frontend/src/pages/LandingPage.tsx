import { Link } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'

export function LandingPage() {
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-base)' }}>
      <Navbar variant="landing" />

      {/* ===== HERO SECTION ===== */}
      <section className="relative flex flex-col justify-center overflow-hidden min-h-[88vh] pt-40 pb-24 px-6 sm:px-12">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `
              radial-gradient(ellipse 75% 48% at 50% 0%, rgba(255, 122, 26, 0.09) 0%, transparent 62%),
              radial-gradient(ellipse 50% 35% at 85% 40%, rgba(242, 109, 109, 0.05) 0%, transparent 55%)
            `,
          }}
        />

        <div className="max-w-[1320px] w-full mx-auto relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] gap-14 items-center">
            {/* Left Copy */}
            <div className="fade-in-up">
              <div
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold mb-7"
                style={{
                  background: 'rgba(255, 122, 26, 0.12)',
                  color: 'var(--accent)',
                  border: '1px solid rgba(255, 122, 26, 0.25)',
                }}
              >
                <span className="w-2 h-2 rounded-full" style={{ background: 'var(--accent)' }} />
                Root cause, not just alerts
              </div>

              <h1
                className="font-black tracking-tight mb-6"
                style={{ fontSize: 'clamp(3.25rem, 6.5vw, 5.25rem)', lineHeight: 0.98, color: '#f8fafc' }}
              >
                RADIX
              </h1>

              <p className="text-lg leading-relaxed max-w-xl mb-10" style={{ color: 'var(--text-secondary)' }}>
                Deterministic rule-based incident correlation for engineering teams. Catch metric anomalies,
                correlate deployments and error logs automatically, and read clear root-cause summaries in seconds.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <Link to="/dashboard" className="btn btn-primary btn-lg">
                  Open dashboard →
                </Link>
                <Link to="/login" className="btn btn-secondary btn-lg">
                  Sign in
                </Link>
                <Link to="/status" className="btn btn-ghost btn-lg">
                  Public status
                </Link>
              </div>
            </div>

            {/* Right Preview Card matching RADIX dashboard */}
            <div className="card-featured fade-in-up p-7 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-3">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase"
                    style={{ background: 'rgba(242, 109, 109, 0.16)', color: '#f88383' }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#f26d6d' }} />
                    LIVE INCIDENT
                  </span>
                  <span className="text-lg font-bold text-white">ecommerce-api</span>
                </div>
                <span
                  className="px-3 py-1 rounded-full text-xs font-bold"
                  style={{ background: '#22c55e', color: '#052e16' }}
                >
                  HIGH · 3 of 3 signals
                </span>
              </div>

              <p className="text-[15px] leading-relaxed mb-6" style={{ color: '#e2e8f0' }}>
                Checkout is failing after the 3:02 PM deploy touching PaymentService.ts. DB latency jumped
                from 45 ms to 670 ms and the log shows a connection pool timeout. Check the new query in the deploy first.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 mb-5">
                {[
                  { title: 'Deploy', sub: '3:02 PM' },
                  { title: 'DB latency', sub: '45 → 670 ms' },
                  { title: 'Log match', sub: 'SQL Timeout' },
                ].map((step) => (
                  <div
                    key={step.title}
                    className="flex-1 rounded-xl px-4 py-3 text-center"
                    style={{ background: '#1c222e', border: '1px solid rgba(255,255,255,0.08)' }}
                  >
                    <p className="text-xs font-semibold text-white">{step.title}</p>
                    <p className="text-xs font-mono mt-1" style={{ color: 'var(--text-secondary)' }}>
                      {step.sub}
                    </p>
                  </div>
                ))}
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-lg shrink-0 mx-auto sm:mx-0"
                  style={{ background: 'var(--accent)', color: '#0b0e14' }}
                >
                  !
                </div>
              </div>

              <p className="text-xs pt-3 border-t border-white/5" style={{ color: 'var(--text-muted)' }}>
                Rule matched: deploy_error_log · rules decided the cause, AI wrote the sentence
              </p>
            </div>
          </div>

          <div className="mt-16 pt-8 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-4 text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
            <span>01 Ingestion → 02 Anomaly detection → 03 Rule correlation → 04 AI summary</span>
            <span>Real-time WebSocket · PostgreSQL · Express</span>
          </div>
        </div>
      </section>

      {/* ===== PROJECT OVERVIEW ===== */}
      <section className="py-24 px-6 sm:px-12 border-t border-white/[0.05]">
        <div className="max-w-[1320px] mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
            <div>
              <p className="text-xs font-mono uppercase tracking-widest mb-3" style={{ color: 'var(--accent)' }}>
                Project Overview
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight mb-5" style={{ color: 'var(--text-primary)' }}>
                Rule-based correlation, one analyst surface
              </h2>
              <p className="text-base leading-relaxed max-w-lg" style={{ color: 'var(--text-secondary)' }}>
                RADIX unifies statistical metric anomaly detection, GitHub deployment webhooks, and log pattern
                matching behind a single engineering dashboard. Instead of paging you with raw noisy alerts,
                the rule engine correlates why a service broke and explains the exact evidence.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {[
                { value: '08', label: 'Deterministic Rules', color: 'var(--accent)' },
                { value: '2σ', label: 'Rolling Baseline', color: '#22c55e' },
                { value: '3/3', label: 'Signal Scoring', color: '#f26d6d' },
                { value: 'WS', label: 'Live Telemetry', color: '#60a5fa' },
              ].map((stat) => (
                <div key={stat.label} className="card-static p-6">
                  <p className="text-3xl font-extrabold mb-1.5" style={{ color: stat.color }}>
                    {stat.value}
                  </p>
                  <p className="text-xs font-mono uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== KEY FEATURES ===== */}
      <section className="py-24 px-6 sm:px-12 border-t border-white/[0.05]">
        <div className="max-w-[1320px] mx-auto">
          <p className="text-xs font-mono uppercase tracking-widest mb-3" style={{ color: 'var(--accent)' }}>
            Capabilities
          </p>
          <h2 className="text-3xl font-extrabold mb-12" style={{ color: 'var(--text-primary)' }}>
            Built for incident triage, not guesswork
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                title: 'Statistical Anomaly Detection',
                desc: 'Tracks rolling 30-reading baselines with mean + 2σ thresholds across error rate and DB latency.',
                badge: 'Baseline Engine',
              },
              {
                title: '8 Explainable Correlation Rules',
                desc: 'Matches deploys, metric spikes, and log keywords deterministically — every decision shows its rule.',
                badge: 'Rule Engine',
              },
              {
                title: 'AI-Written Incident Summaries',
                desc: 'Rules lock in the root cause and confidence score; AI turns the evidence into plain English.',
                badge: 'Readable Output',
              },
              {
                title: 'Confidence Scoring',
                desc: '3 signals matched yields HIGH confidence, 2 yields MEDIUM, 1 yields LOW so engineers prioritize fast.',
                badge: 'Triage Ordering',
              },
              {
                title: 'Similar Incident Memory',
                desc: 'Surfaces past resolved incidents on the same service with resolution times to speed up recovery.',
                badge: 'Historical Context',
              },
              {
                title: 'Auto-Generated Postmortems',
                desc: 'Resolving an incident automatically compiles evidence and team discussion into a postmortem.',
                badge: 'Post-Incident',
              },
            ].map((item) => (
              <div key={item.title} className="card-static p-7">
                <span
                  className="inline-block px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold mb-4"
                  style={{ background: 'var(--accent-subtle)', color: 'var(--accent)' }}
                >
                  {item.badge}
                </span>
                <h3 className="text-base font-bold mb-2.5" style={{ color: 'var(--text-primary)' }}>
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CTA / ENTRY MODULES ===== */}
      <section className="py-24 px-6 sm:px-12 border-t border-white/[0.05]">
        <div className="max-w-[1320px] mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card-static p-8 sm:p-10">
              <h3 className="text-xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
                Incident Workspace
              </h3>
              <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--text-secondary)' }}>
                Monitor live error rates, DB latency gauges, correlated rule flows, and resolve incidents
                with real-time team comments.
              </p>
              <Link to="/dashboard" className="btn btn-primary">
                Open dashboard →
              </Link>
            </div>

            <div className="card-static p-8 sm:p-10">
              <h3 className="text-xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
                Public Status Page
              </h3>
              <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--text-secondary)' }}>
                Share live service uptime and active incident updates with stakeholders on a clean public status view.
              </p>
              <Link to="/status" className="btn btn-secondary">
                View status page →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
