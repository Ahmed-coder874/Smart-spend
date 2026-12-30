/**
 * Persistence facade.
 *
 * - Local development / tests (default): JSON file store (`backend/data/expenses.json`
 *   or `EXPENSES_DATA_FILE` when set).
 * - Production / Vercel: PostgreSQL store when `DATABASE_URL` (or a Vercel Postgres/Neon
 *   URL env var) is configured.
 *
 * The JSON file store is intentionally kept for local development and the existing
 * automated test suite. Vercel's serverless filesystem is ephemeral, so production
 * deployments must configure a PostgreSQL database (see DEPLOYMENT_GUIDE.md).
 */

const postgresUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL_NON_POOLING;

const usePostgres = Boolean(postgresUrl && String(postgresUrl).trim());

// Vercel's filesystem is ephemeral/read-only for runtime writes. Fail fast with a clear
// message instead of silently falling back to JSON storage.
if (!usePostgres && process.env.VERCEL) {
  throw new Error(
    'DATABASE_URL is required on Vercel. Configure a Neon/PostgreSQL connection string in Vercel Project Settings > Environment Variables.'
  );
}

const store = usePostgres ? require('./db/postgresStore') : require('./db/jsonStore');

function getStorageMode() {
  return usePostgres ? 'postgres' : 'json-file';
}

module.exports = {
  ...store,
  // Preferred name for new code; keep ensureDataFile for backward compatibility.
  ensureStorage: store.ensureDataFile,
  ensureDataFile: store.ensureDataFile,
  getStorageMode,
};
