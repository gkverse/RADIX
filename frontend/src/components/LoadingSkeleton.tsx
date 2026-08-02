interface LoadingSkeletonProps {
  type: 'card' | 'text' | 'incident'
  count?: number
}

export function LoadingSkeleton({ type, count = 1 }: LoadingSkeletonProps) {
  const items = Array.from({ length: count }, (_, i) => i)

  if (type === 'card') {
    return (
      <>
        {items.map((i) => (
          <div
            key={i}
            className="rounded-xl p-5"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center gap-2 mb-4">
              <div className="skeleton w-3 h-3 rounded-full" />
              <div className="skeleton h-4 w-32" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <div className="skeleton h-2 w-12 mb-2" />
                <div className="skeleton h-5 w-16" />
              </div>
              <div>
                <div className="skeleton h-2 w-12 mb-2" />
                <div className="skeleton h-5 w-14" />
              </div>
              <div>
                <div className="skeleton h-2 w-8 mb-2" />
                <div className="skeleton h-5 w-10" />
              </div>
            </div>
          </div>
        ))}
      </>
    )
  }

  if (type === 'incident') {
    return (
      <>
        {items.map((i) => (
          <div
            key={i}
            className="rounded-xl p-4"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <div className="skeleton w-2 h-2 rounded-full" />
                  <div className="skeleton h-4 w-36" />
                </div>
                <div className="skeleton h-3 w-full mb-1.5" />
                <div className="skeleton h-3 w-3/4 mb-3" />
                <div className="flex gap-2">
                  <div className="skeleton h-5 w-16 rounded-full" />
                  <div className="skeleton h-5 w-20 rounded-full" />
                </div>
              </div>
              <div className="skeleton h-3 w-12" />
            </div>
          </div>
        ))}
      </>
    )
  }

  // text type
  return (
    <div className="space-y-3">
      {items.map((i) => (
        <div key={i} className="skeleton h-4" style={{ width: `${85 - i * 10}%` }} />
      ))}
    </div>
  )
}