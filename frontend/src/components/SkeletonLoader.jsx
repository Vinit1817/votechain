export function SkeletonLoader({ rows = 3, className = '' }) {
  return (
    <div className={`space-y-3 ${className}`} aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton h-16 rounded-xl" style={{ opacity: 1 - i * 0.15 }} />
      ))}
    </div>
  );
}

export function CardSkeleton({ count = 3 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="glass-card p-6 space-y-4">
          <div className="skeleton h-6 rounded-lg w-3/4" />
          <div className="skeleton h-4 rounded-lg w-full" />
          <div className="skeleton h-4 rounded-lg w-5/6" />
          <div className="skeleton h-10 rounded-xl w-full" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-2" aria-busy="true">
      <div className="skeleton h-10 rounded-xl" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton h-14 rounded-xl" />
      ))}
    </div>
  );
}

export function Spinner({ size = 'md', className = '' }) {
  const sizes = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-8 h-8', xl: 'w-12 h-12' };
  return (
    <div
      className={`${sizes[size]} ${className} border-2 border-transparent rounded-full animate-spin`}
      style={{ borderTopColor: 'var(--purple-light)', borderRightColor: 'var(--purple)' }}
      role="status"
      aria-label="Loading"
    />
  );
}
