const { Pool } = require('pg');
const { buildSeedExpenses } = require('../seedData');

/**
 * PostgreSQL store (production / Vercel deployment).
 *
 * - Uses parameterized queries for all data access.
 * - Creates the `expenses` table on first initialization (idempotent).
 * - Seeds demo data only when the table is empty (first deploy).
 * - Returns the same expense shape as the JSON store so the API contract stays unchanged.
 *
 * Required env:
 *   DATABASE_URL (preferred) or POSTGRES_URL / POSTGRES_PRISMA_URL / POSTGRES_URL_NON_POOLING
 * Optional:
 *   DATABASE_SSL=true|false (defaults to auto-detect; Neon/Vercel URLs use SSL)
 */

let pool;
let initPromise;

function getDatabaseUrl() {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    ''
  ).trim();
}

function shouldUseSsl(connectionString) {
  if (process.env.DATABASE_SSL === 'false') return false;
  if (process.env.DATABASE_SSL === 'true') return { rejectUnauthorized: false };
  // Local Postgres usually has no sslmode and runs on localhost.
  try {
    const url = new URL(connectionString);
    const host = (url.hostname || '').toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') return false;
  } catch {
    // fall through to safe default for remote URLs
  }
  return { rejectUnauthorized: false };
}

function getPool() {
  if (pool) return pool;
  const connectionString = getDatabaseUrl();
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL is not configured. Set DATABASE_URL (or POSTGRES_URL) to a PostgreSQL connection string.'
    );
  }
  pool = new Pool({
    connectionString,
    ssl: shouldUseSsl(connectionString),
    max: Number(process.env.PG_POOL_MAX || 5),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });
  pool.on('error', (err) => {
    // Prevent idle client errors from crashing the process; next query will reconnect.
    console.error('[Postgres pool error]', err.message);
  });
  return pool;
}

function mapRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    amount: Number(row.amount),
    category: row.category,
    // DATE comes back as a JS Date in pg; normalize to YYYY-MM-DD.
    date:
      row.date instanceof Date
        ? row.date.toISOString().slice(0, 10)
        : String(row.date).slice(0, 10),
    description: row.description || '',
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

const CREATE_TABLE_SQL = `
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
`;

/**
 * Ensures the table exists and seeds demo data once (when empty).
 * Safe to call multiple times; concurrent calls share one init promise.
 */
function ensureDataFile() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const db = getPool();
    await db.query(CREATE_TABLE_SQL);

    const { rows } = await db.query('SELECT COUNT(*)::int AS count FROM expenses');
    const count = rows[0]?.count || 0;
    if (count === 0) {
      const seed = buildSeedExpenses();
      // Insert in a transaction so a partial seed never leaves a half-populated table.
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        for (const item of seed) {
          await client.query(
            `INSERT INTO expenses (id, title, amount, category, date, description, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (id) DO NOTHING`,
            [
              item.id,
              item.title,
              item.amount,
              item.category,
              item.date,
              item.description || '',
              item.createdAt,
              item.updatedAt,
            ]
          );
        }
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }
  })().catch((err) => {
    // Allow a retry on next call if initialization fails (e.g. transient DB startup).
    initPromise = undefined;
    throw err;
  });

  return initPromise;
}

async function readAll() {
  await ensureDataFile();
  const { rows } = await getPool().query(
    `SELECT id, title, amount, category, to_char(date, 'YYYY-MM-DD') AS date, description, created_at, updated_at
     FROM expenses
     ORDER BY date DESC, created_at DESC`
  );
  return rows.map(mapRow);
}

async function getExpenseById(id) {
  await ensureDataFile();
  const { rows } = await getPool().query(
    `SELECT id, title, amount, category, to_char(date, 'YYYY-MM-DD') AS date, description, created_at, updated_at
     FROM expenses WHERE id = $1 LIMIT 1`,
    [id]
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

async function createExpense(data) {
  await ensureDataFile();
  const { rows } = await getPool().query(
    `INSERT INTO expenses (id, title, amount, category, date, description, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, title, amount, category, to_char(date, 'YYYY-MM-DD') AS date, description, created_at, updated_at`,
    [
      data.id,
      data.title,
      data.amount,
      data.category,
      data.date,
      data.description || '',
      data.createdAt,
      data.updatedAt,
    ]
  );
  return mapRow(rows[0]);
}

async function updateExpense(id, updates) {
  await ensureDataFile();
  const { rows } = await getPool().query(
    `UPDATE expenses
     SET title = $2,
         amount = $3,
         category = $4,
         date = $5,
         description = $6,
         updated_at = $7
     WHERE id = $1
     RETURNING id, title, amount, category, to_char(date, 'YYYY-MM-DD') AS date, description, created_at, updated_at`,
    [
      id,
      updates.title,
      updates.amount,
      updates.category,
      updates.date,
      updates.description || '',
      updates.updatedAt,
    ]
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

async function deleteExpense(id) {
  await ensureDataFile();
  const { rows } = await getPool().query(
    `DELETE FROM expenses WHERE id = $1
     RETURNING id, title, amount, category, to_char(date, 'YYYY-MM-DD') AS date, description, created_at, updated_at`,
    [id]
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

async function close() {
  if (pool) {
    const p = pool;
    pool = undefined;
    initPromise = undefined;
    await p.end();
  }
}

module.exports = {
  ensureDataFile,
  readAll,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
  close,
};
