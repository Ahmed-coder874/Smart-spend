-- SmartSpend PostgreSQL schema (Neon / Vercel-compatible)
-- Run this once on a fresh database. The app also runs the same CREATE TABLE IF NOT EXISTS
-- statement on startup, but keeping the schema in source control makes deployment explicit.

CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  category VARCHAR(30) NOT NULL,
  date DATE NOT NULL,
  description VARCHAR(300) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses (date DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_created_at ON expenses (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses (category);
