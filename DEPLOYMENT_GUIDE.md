# SmartSpend — Vercel + Neon Deployment Guide

This guide deploys the **entire SmartSpend app (React 19 + Vite frontend and Express 5 API) as one Vercel project** on one domain, with persistent PostgreSQL storage on **Neon**. No Render or other backend host is needed.

## Architecture

| Layer | Path | How Vercel serves it |
| --- | --- | --- |
| Frontend (Vite build) | `frontend/` → `frontend/dist` | Static files + SPA fallback to `/index.html` |
| Backend (Express API) | `api/index.js` → `backend/app.js` | Serverless Function behind `/api/*` |
| Database | `backend/src/db/postgresStore.js` | Neon PostgreSQL via `DATABASE_URL` |

Routing is defined in root `vercel.json`:

- `/api/(.*)` → `/api/index.js` (Express handles `/api/health`, `/api/expenses`, `/api/analytics/summary`)
- `/(.*)` → `/index.html` (client-side React routing / SPA fallback; static assets take precedence)

`api/index.js` exports the Express app from `backend/app.js` directly and **never calls `app.listen()`**. Local development still uses `backend/server.js` normally.

`frontend/src/api/expenseApi.js` calls relative `/api` URLs by default, so in production the frontend and API share the exact same Vercel domain — no `VITE_API_URL` and no localhost URLs are required.

---

## Environment variables

Configure these in **Vercel → Project Settings → Environment Variables** (apply to Production, Preview, and Development as needed).

| Variable | Required | Where | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | **Yes (Vercel)** | Vercel (and local `.env` if using Postgres locally) | Neon PostgreSQL connection string, e.g. `postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require`. Copy the **connection string** from Neon's "Connect" dialog. Never commit it. |
| `CORS_ORIGIN` | Optional | Vercel | Comma-separated extra allowed browser origins (e.g. a custom domain). Same-origin requests and Vercel's `VERCEL_URL` / `VERCEL_PROJECT_PRODUCTION_URL` are allowed automatically. |
| `DATABASE_SSL` | Optional | Vercel | `true` or `false` override. Defaults to SSL enabled for remote hosts and disabled for `localhost`/`127.0.0.1`. Neon works with the default. |
| `PG_POOL_MAX` | Optional | Vercel | Max connections per serverless instance (default `5`). |
| `VITE_API_URL` | **Do not set** | — | Leave unset so the frontend uses same-domain `/api`. |
| `PORT` | Local only | `backend/.env` | Local backend port (default `5000`). Do not set on Vercel. |
| `EXPENSES_DATA_FILE` | Local only | `backend/.env` | Optional JSON file override for local dev/tests. Ignored when `DATABASE_URL` is set. |

`backend/.env.example` is a template with no real secrets. Neon/Vercel-provided aliases `POSTGRES_URL`, `POSTGRES_PRISMA_URL`, and `POSTGRES_URL_NON_POOLING` are also accepted as fallbacks if you prefer not to use `DATABASE_URL`, but **`DATABASE_URL` is the recommended single variable**.

> On Vercel, if no PostgreSQL connection string is set, the API intentionally fails fast with a clear error instead of writing to the ephemeral serverless filesystem. JSON file persistence exists **only** for local development and tests.

---

## Step 1 — Create the Neon PostgreSQL database (manual)

1. Sign in to [Neon](https://neon.tech/) and create a project (e.g. `smartspend`).
2. Choose a region close to your Vercel project region and create a database (default `neondb` is fine).
3. Open **Connect** on the Neon dashboard and copy the **connection string** (it includes the username, password, host, database name, and `sslmode=require`).
   - If you see a pooled and a non-pooled string, either works for this app; the pooled string (`-pooler` host) is recommended for serverless.
4. Keep this string private — it will be pasted into Vercel as `DATABASE_URL`, never into source code or frontend files.

### Schema / migration

The API creates the table and indexes automatically on first request via idempotent `CREATE TABLE IF NOT EXISTS` statements (see `backend/src/db/postgresStore.js`). It also seeds realistic demo expenses **only when the `expenses` table is empty**.

If you prefer to create the schema explicitly before the first deployment, run `backend/db/schema.sql` in the **Neon SQL Editor**:

1. Neon dashboard → **SQL Editor** → select your database.
2. Paste the contents of `backend/db/schema.sql` and click **Run**.

Schema:

```sql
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
```

All queries use parameterized statements (`$1`, `$2`, …), and API input validation in `backend/src/validation.js` is unchanged. Existing JSON data can be migrated by importing it into the `expenses` table (map `createdAt`/`updatedAt` to `created_at`/`updated_at`).

---

## Step 2 — Create ONE Vercel project (manual)

1. Push this repository to GitHub (branch `main`): `https://github.com/Ahmed-coder874/Smart-spend.git`.
2. Go to [Vercel → Add New → Project](https://vercel.com/new) and import that GitHub repository.
3. **Keep the Root Directory as the repository root** (`.`). Do **not** set Root Directory to `frontend` or `backend` — root `vercel.json` expects the full monorepo layout.
4. Framework Preset: Vercel will detect `vercel.json`; `installCommand`, `buildCommand`, and `outputDirectory` come from `vercel.json`:
   - Install: `npm install && npm install --prefix backend && npm install --prefix frontend`
   - Build: `npm run build --prefix frontend`
   - Output: `frontend/dist`
5. Under **Environment Variables**, add:
   - `DATABASE_URL` = the Neon connection string from Step 1
   - (Optional) `CORS_ORIGIN` = your custom domain if you use one
6. Click **Deploy**.

### Verify after deployment (manual)

1. Open `https://<your-vercel-domain>/api/health` — expect:
   ```json
   { "status": "ok", "service": "SmartSpend API", "storage": "postgres" }
   ```
   If you see an error mentioning `DATABASE_URL is required on Vercel`, the env var is missing or not enabled for that environment (Production/Preview). Redeploy after adding it.
2. Open `https://<your-vercel-domain>/` — the React dashboard should load with no console/CORS errors.
3. Create an expense in the UI, refresh the page, then check the Neon SQL Editor:
   ```sql
   SELECT id, title, amount, category, date FROM expenses ORDER BY created_at DESC LIMIT 10;
   ```
   The new expense should be present. Also check `/api/expenses`, `/api/analytics/summary`, update, and delete.
4. Optional: attach a custom domain in **Vercel → Project Settings → Domains**; same-origin CORS works automatically, and `CORS_ORIGIN` is only needed for separate origins.

---

## Local development (unchanged)

```bash
# Terminal 1 — backend (uses backend/data/expenses.json by default)
cd backend
npm install
npm run dev          # http://localhost:5000/api/health

# Terminal 2 — frontend
cd frontend
npm install
npm run dev          # http://localhost:5173 (Vite proxies /api to localhost:5000)
```

To test the PostgreSQL store locally, set `DATABASE_URL` in `backend/.env` (or your shell) before starting `backend/server.js`. Without `DATABASE_URL`, local dev and `npm test` continue to use the JSON file store.

Run checks locally:

```bash
npm run build --prefix frontend
npm test --prefix backend
npm test --prefix frontend
```

---

## Notes & limitations

- Do not set `VITE_API_URL` to a localhost or separate backend URL in production; the built frontend uses `/api` on the same domain.
- Never put `DATABASE_URL` or any secret in `frontend/` or in `VITE_*` variables — `VITE_*` values are embedded into the browser bundle.
- The Postgres store seeds demo expenses once when the table is empty; after that, your data in Neon is the source of truth.
- Serverless functions are stateless; all persistence lives in Neon PostgreSQL.
