import { useState } from 'react';
import { formatCompactCurrency, formatCurrency } from '../../utils/formatters';

/**
 * Calculates clean rounded axis ticks (4 intervals) for the Y axis.
 */
function getNiceTicks(maxValue) {
  if (maxValue <= 0) return [0, 250, 500, 750, 1000];
  const roughStep = maxValue / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const residual = roughStep / magnitude;
  let niceResidual = 10;
  if (residual <= 1) niceResidual = 1;
  else if (residual <= 2) niceResidual = 2;
  else if (residual <= 2.5) niceResidual = 2.5;
  else if (residual <= 5) niceResidual = 5;
  const niceStep = niceResidual * magnitude;
  return [0, 1, 2, 3, 4].map((i) => i * niceStep);
}

/**
 * Builds an SVG path for a rectangle with rounded top corners only.
 */
function topRoundedRectPath(x, y, width, height, radius) {
  if (height <= 0) return '';
  const r = Math.min(radius, width / 2, height);
  return [
    `M ${x} ${y + height}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    `L ${x + width - r} ${y}`,
    `Q ${x + width} ${y} ${x + width} ${y + r}`,
    `L ${x + width} ${y + height}`,
    'Z',
  ].join(' ');
}

/**
 * Responsive 6-month spending bar chart with grid lines, hover tooltips and current-month highlight.
 */
export default function MonthlyBarChart({ data = [] }) {
  const [hoveredMonth, setHoveredMonth] = useState(null);

  const W = 640;
  const H = 280;
  const padLeft = 64;
  const padRight = 20;
  const padTop = 24;
  const padBottom = 40;
  const plotW = W - padLeft - padRight;
  const plotH = H - padTop - padBottom;

  const maxValue = Math.max(...data.map((d) => d.total), 0);
  const ticks = getNiceTicks(maxValue);
  const niceMax = ticks[ticks.length - 1] || 1;

  const bandWidth = plotW / Math.max(data.length, 1);
  const barWidth = Math.min(56, bandWidth * 0.56);

  const activeBar = data.find((d) => d.month === hoveredMonth) || null;
  const activeIndex = data.findIndex((d) => d.month === hoveredMonth);

  // Compute HTML tooltip position in percentages of the SVG box
  const tooltipLeftPct =
    activeBar && activeIndex >= 0
      ? Math.min(
          86,
          Math.max(
            14,
            ((padLeft + activeIndex * bandWidth + bandWidth / 2) / W) * 100
          )
        )
      : 50;

  return (
    <div className="bar-chart-wrapper">
      <div className="bar-chart-canvas">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="bar-svg"
          role="img"
          aria-label="Monthly expenses bar chart for the last six months"
        >
          <defs>
            <linearGradient id="currentMonthGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#635bff" />
              <stop offset="100%" stopColor="#8b5cf6" />
            </linearGradient>
            <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#c4b5fd" />
              <stop offset="100%" stopColor="#ddd6fe" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines and Y labels */}
          {ticks.map((tick) => {
            const y = padTop + plotH - (tick / niceMax) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  x2={W - padRight}
                  y1={y}
                  y2={y}
                  stroke={tick === 0 ? '#d1d5e4' : '#edf0f7'}
                  strokeWidth="1"
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="bar-axis-label"
                >
                  {formatCompactCurrency(tick)}
                </text>
              </g>
            );
          })}

          {/* Bars */}
          {data.map((item, index) => {
            const barHeight = niceMax > 0 ? (item.total / niceMax) * plotH : 0;
            const x = padLeft + index * bandWidth + (bandWidth - barWidth) / 2;
            const y = padTop + plotH - barHeight;
            const isHovered = hoveredMonth === item.month;
            const fill = item.isCurrentMonth
              ? 'url(#currentMonthGradient)'
              : isHovered
                ? '#8b5cf6'
                : 'url(#barGradient)';

            return (
              <g
                key={item.month}
                className="bar-group"
                onMouseEnter={() => setHoveredMonth(item.month)}
                onMouseLeave={() => setHoveredMonth(null)}
              >
                {/* Invisible full-height hover column for easy targeting */}
                <rect
                  x={padLeft + index * bandWidth}
                  y={padTop}
                  width={bandWidth}
                  height={plotH}
                  fill="transparent"
                />
                {/* Minimum 3px stub so zero months are still visible/clickable */}
                <path
                  d={topRoundedRectPath(x, y, barWidth, Math.max(barHeight, item.total > 0 ? 4 : 0), 9)}
                  fill={fill}
                  opacity={hoveredMonth && !isHovered ? 0.65 : 1}
                  className="bar-shape"
                />
                <text
                  x={x + barWidth / 2}
                  y={H - 14}
                  textAnchor="middle"
                  className={`bar-x-label ${item.isCurrentMonth ? 'current' : ''}`}
                >
                  {item.label}
                  {item.isCurrentMonth ? ' •' : ''}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating HTML tooltip */}
        {activeBar && (
          <div
            className="chart-tooltip"
            style={{
              left: `${tooltipLeftPct}%`,
              top: `${Math.max(2, ((padTop + plotH - (activeBar.total / niceMax) * plotH) / H) * 100 - 3)}%`,
            }}
          >
            <span className="tooltip-title">{activeBar.fullLabel}</span>
            <strong className="tooltip-value">{formatCurrency(activeBar.total)}</strong>
            <span className="tooltip-sub">
              {activeBar.count} {activeBar.count === 1 ? 'expense' : 'expenses'}
            </span>
          </div>
        )}
      </div>

      <div className="bar-legend-note">
        <span className="bar-key-item">
          <span className="bar-key-swatch current" /> Current month
        </span>
        <span className="bar-key-item">
          <span className="bar-key-swatch previous" /> Previous months
        </span>
        <span className="bar-key-hint">Hover over bars for details</span>
      </div>
    </div>
  );
}
