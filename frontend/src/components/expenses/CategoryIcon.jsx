import { getCategoryMeta } from '../../constants';

/**
 * Rounded category icon tile used in transaction lists and detail cards.
 */
export default function CategoryIcon({ category, size = 'md' }) {
  const meta = getCategoryMeta(category);
  const Icon = meta.icon;
  return (
    <span
      className={`category-icon category-icon-${size}`}
      style={{ backgroundColor: meta.bg, color: meta.color }}
      aria-hidden="true"
    >
      <Icon size={size === 'sm' ? 16 : 19} />
    </span>
  );
}
