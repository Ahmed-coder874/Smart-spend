import { getCategoryMeta } from '../../constants';

/**
 * Colored pill badge for an expense category.
 */
export default function CategoryBadge({ category }) {
  const meta = getCategoryMeta(category);
  return (
    <span
      className="category-badge"
      style={{ backgroundColor: meta.bg, color: meta.color }}
    >
      <span
        className="category-badge-dot"
        style={{ backgroundColor: meta.color }}
        aria-hidden="true"
      />
      {category}
    </span>
  );
}
