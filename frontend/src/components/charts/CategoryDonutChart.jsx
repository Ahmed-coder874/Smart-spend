import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { getCategoryMeta } from '../../constants';
import { formatCurrency } from '../../utils/formatters';

/**
 * Interactive SVG donut chart with a synchronized legend list.
 * Built with pure SVG + CSS (no external chart dependency) so bundle stays small and crisp.
 */
export default function CategoryDonutChart({
  data = [],
  total = 0,
  limit,
  showLegend = true,
  onViewAll,
  emptyMessage = 'Add expenses to see how your spending splits across categories.',
}) {
  const [activeCategory, setActiveCategory] = useState(null);

  const center = 110;
  const radius = 82;
  const circumference = 2 * Math.PI * radius;
  const gap = data.length > 1 ? 5 : 0;
  const halfGapAngle = ((gap / 2) / radius) * (180 / Math.PI);

  const activeItem = data.find((d) => d.category === activeCategory) || null;
  const visibleLegend = typeof limit === 'number' ? data.slice(0, limit) : data;
  const hiddenCount = data.length - visibleLegend.length;

  // Precompute cumulative start fractions for arc placement
  let cumulative = 0;
  const segments = data.map((item) => {
    const fraction = total > 0 ? item.total / total : 0;
    const startFraction = cumulative;
    cumulative += fraction;
    const arcLength = Math.max(fraction * circumference - gap, fraction > 0 ? 1 : 0);
    return { ...item, startFraction, arcLength };
  });

  return (
    <div className={`donut-layout ${!showLegend || data.length === 0 ? 'no-legend' : ''}`}>
      <div className="donut-chart-box">
        <svg
          viewBox="0 0 220 220"
          className="donut-svg"
          role="img"
          aria-label={`Category spending donut chart, total ${formatCurrency(total)}`}
        >
          {/* Track ring */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#f1f3fa"
            strokeWidth="26"
          />

          {total > 0 &&
            segments.map((seg) => {
              const meta = getCategoryMeta(seg.category);
              const isActive = activeCategory === seg.category;
              const dimmed = activeCategory !== null && !isActive;
              const startAngle =
                seg.startFraction * 360 - 90 + (data.length > 1 ? halfGapAngle : 0);

              return (
                <circle
                  key={seg.category}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={meta.color}
                  strokeWidth={isActive ? 32 : 26}
                  strokeDasharray={`${seg.arcLength} ${circumference}`}
                  transform={`rotate(${startAngle} ${center} ${center})`}
                  opacity={dimmed ? 0.3 : 1}
                  className="donut-slice"
                  onMouseEnter={() => setActiveCategory(seg.category)}
                  onMouseLeave={() => setActiveCategory(null)}
                >
                  <title>{`${seg.category}: ${formatCurrency(seg.total)} (${seg.percentage}%)`}</title>
                </circle>
              );
            })}
        </svg>

        {/* Center metric overlay */}
        <div className="donut-center">
          {activeItem ? (
            <>
              <span className="donut-center-label">{activeItem.category}</span>
              <strong className="donut-center-value">
                {formatCurrency(activeItem.total)}
              </strong>
              <span className="donut-center-sub" style={{ color: getCategoryMeta(activeItem.category).color }}>
                {activeItem.percentage}% of total
              </span>
            </>
          ) : (
            <>
              <span className="donut-center-label">Total Spent</span>
              <strong className="donut-center-value">{formatCurrency(total)}</strong>
              <span className="donut-center-sub">
                {data.length} {data.length === 1 ? 'category' : 'categories'}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Legend / Breakdown list */}
      {showLegend && (data.length > 0 ? (
        <div className="donut-legend">
          {visibleLegend.map((item) => {
            const meta = getCategoryMeta(item.category);
            return (
              <button
                type="button"
                key={item.category}
                className={`legend-item ${activeCategory === item.category ? 'active' : ''}`}
                onMouseEnter={() => setActiveCategory(item.category)}
                onMouseLeave={() => setActiveCategory(null)}
                onFocus={() => setActiveCategory(item.category)}
                onBlur={() => setActiveCategory(null)}
              >
                <span className="legend-left">
                  <span
                    className="legend-dot"
                    style={{ backgroundColor: meta.color }}
                    aria-hidden="true"
                  />
                  <span className="legend-name">{item.category}</span>
                </span>
                <span className="legend-right">
                  <span className="legend-amount">{formatCurrency(item.total)}</span>
                  <span className="legend-pct">{item.percentage}%</span>
                </span>
              </button>
            );
          })}

          {hiddenCount > 0 && onViewAll && (
            <button type="button" className="legend-view-all" onClick={onViewAll}>
              +{hiddenCount} more {hiddenCount === 1 ? 'category' : 'categories'} · View full breakdown
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      ) : (
        <div className="chart-empty-hint">
          <p>{emptyMessage}</p>
        </div>
      ))}

      {data.length === 0 && !showLegend && (
        <div className="chart-empty-hint">
          <p>{emptyMessage}</p>
        </div>
      )}
    </div>
  );
}
