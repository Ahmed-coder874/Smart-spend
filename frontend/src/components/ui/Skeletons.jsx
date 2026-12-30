/**
 * Skeleton loading placeholders shown while the initial API request is in flight.
 */
export function DashboardSkeleton() {
  return (
    <div className="page-stack" aria-busy="true" aria-label="Loading dashboard">
      <div className="stats-grid">
        {[1, 2, 3].map((i) => (
          <div key={i} className="card skeleton-card">
            <div className="skeleton skeleton-line-sm" />
            <div className="skeleton skeleton-line-lg" />
            <div className="skeleton skeleton-line-xs" />
          </div>
        ))}
      </div>
      <div className="grid-2">
        <div className="card skeleton-chart">
          <div className="skeleton skeleton-line-md" />
          <div className="skeleton skeleton-block" />
        </div>
        <div className="card skeleton-chart">
          <div className="skeleton skeleton-line-md" />
          <div className="skeleton skeleton-block" />
        </div>
      </div>
      <div className="card skeleton-chart">
        <div className="skeleton skeleton-line-md" />
        <div className="skeleton skeleton-block-short" />
      </div>
    </div>
  );
}
