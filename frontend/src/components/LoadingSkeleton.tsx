interface LoadingSkeletonProps {
  type?: 'card' | 'incident' | 'chart' | 'text' | 'service'
  count?: number
}

export function LoadingSkeleton({ type = 'card', count = 3 }: LoadingSkeletonProps) {
  if (type === 'card') {
    return (
      <div className="space-y-4">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="card">
            <div className="space-y-3">
              <div className="skeleton h-6 w-3/4"></div>
              <div className="skeleton h-4 w-full"></div>
              <div className="skeleton h-4 w-5/6"></div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (type === 'incident') {
    return (
      <div className="space-y-3">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="card">
            <div className="flex justify-between items-start gap-4">
              <div className="flex-1 space-y-2">
                <div className="skeleton h-5 w-2/3"></div>
                <div className="skeleton h-4 w-full"></div>
              </div>
              <div className="space-y-2">
                <div className="skeleton h-6 w-20"></div>
                <div className="skeleton h-6 w-20"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (type === 'service') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="card">
            <div className="space-y-3">
              <div className="flex justify-between">
                <div className="skeleton h-6 w-1/2"></div>
                <div className="skeleton h-4 w-4 rounded-full"></div>
              </div>
              <div className="skeleton h-4 w-full"></div>
              <div className="skeleton h-4 w-5/6"></div>
              <div className="skeleton h-4 w-4/5"></div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (type === 'chart') {
    return (
      <div className="card h-80">
        <div className="space-y-4">
          <div className="skeleton h-6 w-1/4"></div>
          <div className="skeleton h-64 w-full"></div>
        </div>
      </div>
    )
  }

  if (type === 'text') {
    return (
      <div className="space-y-3">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="skeleton h-4 w-full"></div>
        ))}
      </div>
    )
  }

  return null
}