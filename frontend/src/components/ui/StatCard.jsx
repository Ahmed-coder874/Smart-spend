/**
 * Reusable KPI summary card with gradient icon tile, ambient glow accent and metric footer.
 */
export default function StatCard({ label, value, icon: Icon, tone = 'purple', footer, children }) {
  return (
    <article className={`stat-card stat-glow-${tone}`}>
      <div className="stat-card-top">
        <span className="stat-label">{label}</span>
        <span className={`stat-icon stat-icon-${tone}`} aria-hidden="true">
          <Icon size={20} strokeWidth={2.2} />
        </span>
      </div>
      <div className="stat-value">{value}</div>
      {(footer || children) && <div className="stat-footer">{children || footer}</div>}
    </article>
  );
}
