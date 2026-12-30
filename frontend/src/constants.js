import {
  Utensils,
  Plane,
  ShoppingBag,
  Home,
  Receipt,
  Tv,
  HeartPulse,
  GraduationCap,
  Layers,
  LayoutDashboard,
  ReceiptText,
  PieChart,
} from 'lucide-react';

/**
 * Central category configuration — labels must match the backend CATEGORIES list.
 * Includes distinct colors, soft background tints and Lucide icons for visual consistency.
 */
export const CATEGORIES = [
  { name: 'Food', color: '#f97316', bg: '#fff3e8', icon: Utensils },
  { name: 'Travel', color: '#0ea5e9', bg: '#e8f7fe', icon: Plane },
  { name: 'Shopping', color: '#ec4899', bg: '#fdeaf4', icon: ShoppingBag },
  { name: 'Rent', color: '#6366f1', bg: '#eef0ff', icon: Home },
  { name: 'Bills', color: '#eab308', bg: '#fef9e2', icon: Receipt },
  { name: 'Entertainment', color: '#a855f7', bg: '#f6ecff', icon: Tv },
  { name: 'Healthcare', color: '#ef4444', bg: '#feecec', icon: HeartPulse },
  { name: 'Education', color: '#14b8a6', bg: '#e4f9f6', icon: GraduationCap },
  { name: 'Others', color: '#64748b', bg: '#eef2f7', icon: Layers },
];

export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name);

export function getCategoryMeta(categoryName) {
  return CATEGORIES.find((c) => c.name === categoryName) || CATEGORIES[CATEGORIES.length - 1];
}

export const LIMITS = {
  TITLE_MAX: 100,
  DESCRIPTION_MAX: 300,
  AMOUNT_MAX: 10000000,
};

export const SORT_OPTIONS = [
  { value: 'date-desc', label: 'Newest first' },
  { value: 'date-asc', label: 'Oldest first' },
  { value: 'amount-desc', label: 'Amount: High to Low' },
  { value: 'amount-asc', label: 'Amount: Low to High' },
];

export const CURRENCY = {
  code: 'INR',
  locale: 'en-IN',
  symbol: '₹',
};

/**
 * Single source of truth for navigation items, page titles and subtitles
 * shared by Sidebar, MobileNav and Topbar (prevents label/subtitle drift).
 */
export const NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    subtitle: 'Track your spending and stay on top of your finances',
    icon: LayoutDashboard,
    tone: 'purple',
  },
  {
    id: 'expenses',
    label: 'Transactions',
    subtitle: 'Add, edit, search and organize all your expense records',
    icon: ReceiptText,
    tone: 'blue',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    subtitle: 'Visualize category breakdowns and monthly spending patterns',
    icon: PieChart,
    tone: 'purple',
  },
];
