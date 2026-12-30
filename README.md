# SmartSpend – Personal Expense Tracker

A complete, modern, responsive full-stack personal expense tracker built for the **AI Assisted Software Development Lab**.

SmartSpend uses **React.js (Vite)** with pure **CSS3** on the frontend, **Node.js + Express.js** for a RESTful backend, and **JSON file-based persistent storage** (atomic writes with a concurrency-safe write queue). All data shown in the UI is fetched from and persisted to the backend — there are no fake API responses or non-functional buttons.

---

## Table of Contents
- [Features](#features)
- [Technologies Used](#technologies-used)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Running the Application](#running-the-application)
- [REST API Documentation](#rest-api-documentation)
- [API Testing (Postman / Thunder Client)](#api-testing-postman--thunder-client)
- [Automated Testing & Verification](#automated-testing--verification)
- [Screenshots](#screenshots)
- [Configuration & Data Management](#configuration--data-management)

---

## Features

### Dashboard
- Exactly three summary KPI cards — **Total Expenses** (with 6-month SVG sparkline and active-category note), **Monthly Expenses** (with month-over-month comparison badge), and **Transactions** (with current-month count and average-per-expense pill).
- **Category-wise Spending** interactive SVG donut chart with synchronized hover legend and percentages.
- **Monthly Spending** bar chart for the last 6 months with hover tooltips and summary insights (6-month total, monthly average, highest month).
- **Recent Transactions** real data table (`<table>`) showing the latest 5 expenses with category badges, dates, amounts, and quick Edit and Delete actions (adapts cleanly on narrow phones without horizontal page overflow).

### Transactions (Expense Management)
- Sidebar, topbar and mobile navigation label this view **Transactions**.
- Add, edit, and delete expenses (all persisted via the Express REST API to JSON storage).
- **Attractive Add Expense form:**
  - **Hero amount input** with large `₹` prefix and `INR` badge on a soft gradient panel.
  - **3×3 category radio-tile picker** with color-coded category icons and selected-state checkmarks (keyboard-accessible native radio inputs).
  - **Today / Yesterday quick date chips** alongside the native date picker.
  - Fields: **Title**, **Amount**, **Category**, **Date**, and **Description**.
- **Input validation** on both client and server with clear inline field messages, character counters, and server-error banners.
- **Delete confirmation dialog** to prevent accidental deletion (with Cancel / Confirm).

### Categories (9 fixed categories)
`Food` • `Travel` • `Shopping` • `Rent` • `Bills` • `Entertainment` • `Healthcare` • `Education` • `Others`

### Search, Filters & Sorting
- Search expenses by **title** (case-insensitive, with one-click clear).
- Filter by **category**, or by **specific date**.
- Sort by **date** (newest/oldest) and **amount** (high-to-low / low-to-high) — via dropdown or clickable table column headers.
- Active filter chips, filtered result count and filtered total amount, plus **Reset filters** and attractive empty states (differentiating "no expenses at all" from "no search results").

### Analytics
- **Total Expense Summary** cards (total, current month, monthly average, top category).
- **Category-wise Expense Chart** (donut) with a detailed breakdown table showing transaction count, percentage share bars, and totals.
- **Monthly Spending Chart** with **6 Months / 12 Months** toggle and monthly breakdown tiles.

### Responsive Design & UX
- Modern light theme, white cards, rounded corners, subtle shadows, and purple/blue gradient accents (`#635bff` → `#7c3aed` → `#3b82f6`).
- Gradient primary buttons and active sidebar pill, gradient icon tiles on KPI cards, top gradient accent bar on modals, and clean card-header icon badges.
- **Desktop** (`>1024px`): full sidebar with labels, gradient Add Expense button, and a top-category insight card.
- **Tablet** (`769px–1024px`): compact icon-rail sidebar.
- **Mobile** (`≤768px`): hidden sidebar, thumb-friendly fixed bottom navigation bar (**Dashboard**, **Transactions**, **Analytics**), stacked expense cards on the Transactions view, and a compact responsive recent-transactions table on the Dashboard.
- Toast notifications for real API outcomes, skeleton loading states, and a connection-error screen with Retry when the backend is unreachable.

---

## Technologies Used

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 7, JavaScript (ES Modules / JSX) |
| Styling | Pure CSS3 (CSS variables, Flexbox, CSS Grid, media queries, keyframe animations) |
| Icons | `lucide-react` |
| Charts | Custom SVG + CSS components (lightweight, zero heavy chart libraries) |
| Backend | Node.js (v18+ / v24), Express.js 5, `cors` |
| Persistence | File-based JSON storage (`fs/promises` with atomic temp-file rename + write queue) |
| Testing | Node.js built-in test runner (`node:test`) + Postman / Thunder Client |

**Minimal dependencies:**
- Backend: `express`, `cors` (uses Node's built-in `node --watch` instead of `nodemon`, and built-in `crypto.randomUUID()` instead of `uuid`).
- Frontend: `react`, `react-dom`, `lucide-react` (dev: `vite`, `@vitejs/plugin-react`).

---

## Project Structure

```text
Report/
├── README.md
├── .gitignore
├── SmartSpend.postman_collection.json   # Importable Postman / Thunder Client collection
├── screenshots/                         # Screenshots of desktop, tablet, mobile views
├── backend/
│   ├── package.json
│   ├── app.js                           # Express app setup, middleware, routes & error handlers
│   ├── server.js                        # Entry point — initializes storage and starts HTTP server
│   ├── data/
│   │   └── expenses.json                # Persistent JSON database (seeded on first run)
│   ├── src/
│   │   ├── constants.js                 # Categories and validation limits
│   │   ├── db.js                        # JSON read/write, seeding, atomic writes & write queue
│   │   ├── seedData.js                  # Realistic sample data for first-time initialization
│   │   ├── validation.js                # Server-side input validation & sanitization
│   │   ├── analytics.js                 # Aggregation logic for summary endpoint
│   │   └── routes/
│   │       ├── expenseRoutes.js         # CRUD routes for /api/expenses
│   │       └── analyticsRoutes.js       # Route for /api/analytics/summary
│   └── tests/
│       └── api.test.js                  # Automated API integration tests (node:test)
└── frontend/
    ├── package.json
    ├── vite.config.js                   # Vite config + /api proxy to http://localhost:5000
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx                      # Root layout, navigation, modals, CRUD handlers
        ├── constants.js                 # Category metadata (colors, icons), sort options, currency
        ├── api/
        │   └── expenseApi.js            # Fetch wrapper for all REST API calls (throws ApiError)
        ├── hooks/
        │   ├── useExpenses.js           # Loads expenses & summary; CRUD sync with API
        │   └── useToast.jsx             # Toast notifications context/provider
        ├── utils/
        │   ├── formatters.js            # INR currency, date and compact number formatting
        │   └── validation.js            # Client-side form validation rules
        ├── styles/
        │   └── index.css                # Complete CSS3 design system & responsive rules
        └── components/
            ├── layout/                  # Sidebar.jsx, Topbar.jsx, MobileNav.jsx
            ├── dashboard/               # Dashboard.jsx
            ├── expenses/                # ExpensesView, ExpenseForm, FilterBar, ExpenseTable,
            │                            # CategoryBadge, CategoryIcon
            ├── analytics/               # Analytics.jsx
            ├── charts/                  # CategoryDonutChart.jsx, MonthlyBarChart.jsx, Sparkline.jsx
            └── ui/                      # Modal, ConfirmDialog, StatCard, EmptyState, Skeletons
```

---

## Prerequisites

- **Node.js** v18 or newer (developed and tested on Node v24.20.0; `npm` v11). Verify with:
  ```bash
  node --version
  npm --version
  ```

---

## Installation

1. Open two terminals (or run commands sequentially) inside the project root (`Report` folder).

2. **Install backend dependencies:**
   ```bash
   cd backend
   npm install
   ```

3. **Install frontend dependencies:**
   ```bash
   cd frontend
   npm install
   ```

---

## Running the Application

You need **both servers running at the same time** in two separate terminals.

### Terminal 1 — Backend API (port 5000)
```bash
cd backend
npm run dev
```
(Uses `node --watch server.js` for auto-restart on file changes. Or use `npm start` for normal production mode.)

- API base URL: `http://localhost:5000/api`
- Health check: `http://localhost:5000/api/health`

### Terminal 2 — Frontend Dev Server (port 5173)
```bash
cd frontend
npm run dev
```

- Open **`http://localhost:5173`** in your browser.
- Vite automatically proxies all `/api/*` requests from `localhost:5173` to `localhost:5000` — no CORS errors and no extra configuration required.

### Production Build & Preview
```bash
cd frontend
npm run build
npm run preview
```
Preview runs at `http://localhost:4173` and also proxies `/api` to `http://localhost:5000` (backend must be running).

---

## REST API Documentation

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description | Success Status | Error Statuses |
|---|---|---|---|---|
| GET | `/api/expenses` | Get all expenses (newest date first). Supports optional query filters | `200` | `500` |
| GET | `/api/expenses/:id` | Get a single expense by ID | `200` | `404`, `500` |
| POST | `/api/expenses` | Create a new expense | `201` | `400`, `413`, `500` |
| PUT | `/api/expenses/:id` | Update all fields of an existing expense | `200` | `400`, `404`, `500` |
| DELETE | `/api/expenses/:id` | Delete an expense by ID | `200` | `404`, `500` |
| GET | `/api/analytics/summary` | Get aggregated analytics, category & monthly breakdowns | `200` | `500` |
| GET | `/api/health` | Health check (bonus endpoint) | `200` | — |

### 1. `GET /api/expenses`
Optional query parameters:
- `search` — filters by title substring (case-insensitive)
- `category` — exact category name (e.g. `Food`)
- `date` — exact date in `YYYY-MM-DD` format
- `sortBy` — `date`, `amount`, or `title` (default `date`)
- `order` — `asc` or `desc` (default `desc`)

**Example:** `GET /api/expenses?category=Food&sortBy=amount&order=asc`

**Response `200 OK`:**
```json
[
  {
    "id": "3f1a2c4e-....",
    "title": "Supermarket Groceries",
    "amount": 2840.5,
    "category": "Food",
    "date": "2026-12-03",
    "description": "Weekly groceries, fruits and dairy items",
    "createdAt": "2026-12-28T10:00:00.000Z",
    "updatedAt": "2026-12-28T10:00:00.000Z"
  }
]
```

### 2. `GET /api/expenses/:id`
Returns the matching expense object (`200`) or:
**Response `404 Not Found`:**
```json
{ "message": "Expense not found with the given ID." }
```

### 3. `POST /api/expenses`
**Request Body (`application/json`):**
```json
{
  "title": "Team Lunch",
  "amount": 650.75,
  "category": "Food",
  "date": "2026-12-29",
  "description": "Lunch at campus cafe"
}
```

**Response `201 Created`:** Returns the created expense including generated `id`, `createdAt`, and `updatedAt`.

### 4. `PUT /api/expenses/:id`
**Request Body:** Same fields as `POST` (all fields validated). Updates the record while preserving its `id` and `createdAt`, and updating `updatedAt`.

**Response `200 OK`:** Updated expense object.

### 5. `DELETE /api/expenses/:id`
**Response `200 OK`:**
```json
{
  "message": "Expense deleted successfully.",
  "expense": { "id": "...", "title": "Team Lunch", "amount": 650.75, "category": "Food", "date": "2026-12-29", "description": "Lunch at campus cafe" }
}
```

### 6. `GET /api/analytics/summary`
**Response `200 OK` structure:**
```json
{
  "totalExpenses": 130217.5,
  "currentMonthExpenses": 24079.5,
  "previousMonthExpenses": 27150,
  "currentMonthTransactions": 8,
  "transactionCount": 32,
  "averageExpense": 4069.3,
  "categorySummary": [
    { "category": "Rent", "total": 86000, "count": 6, "percentage": 66.04 },
    { "category": "Food", "total": 12320.5, "count": 6, "percentage": 9.46 }
  ],
  "monthlySummary": [
    { "month": "2026-07", "label": "Jul", "fullLabel": "Jul 2026", "total": 15590, "count": 3, "isCurrentMonth": false },
    { "month": "2026-08", "label": "Aug", "fullLabel": "Aug 2026", "total": 18610, "count": 3, "isCurrentMonth": false }
  ],
  "topCategory": { "category": "Rent", "total": 86000, "count": 6, "percentage": 66.04 },
  "recentTransactions": [
    { "id": "...", "title": "Dinner at Italian Bistro", "amount": 1350, "category": "Food", "date": "2026-12-14", "description": "Weekend dinner outing", "createdAt": "...", "updatedAt": "..." }
  ],
  "generatedAt": "2026-12-29T10:00:00.000Z"
}
```

### Validation Rules & Error Responses

| Field | Validation Rules |
|---|---|
| `title` | Required, non-empty string after trimming, max 100 characters |
| `amount` | Required positive finite number (`> 0`), max `10,000,000`; rounded to 2 decimals |
| `category` | Required, must be one of the 9 allowed categories |
| `date` | Required real calendar date in `YYYY-MM-DD` format (rejects `2026-02-30`) |
| `description` | Optional string, max 300 characters (defaults to `""`) |

**`400 Bad Request` example:**
```json
{
  "message": "Validation failed. Please fix the highlighted fields.",
  "errors": {
    "title": "Title is required and cannot be empty.",
    "amount": "Amount must be greater than zero.",
    "category": "Category must be one of: Food, Travel, Shopping, Rent, Bills, Entertainment, Healthcare, Education, Others."
  }
}
```
Other error codes:
- `400` — Malformed JSON body (`{ "message": "Invalid JSON payload in request body." }`)
- `404` — Non-existent expense ID or unknown `/api/...` route
- `413` — Request body exceeds 100 KB limit
- `500` — Unexpected server or file-system error (`{ "message": "Internal server error while processing your request." }`)

---

## API Testing (Postman / Thunder Client)

1. Start the backend (`cd backend && npm run dev`).
2. Open **Postman** or **Thunder Client** (VS Code extension).
3. **Import** `SmartSpend.postman_collection.json` from the project root (supported by both Postman and Thunder Client).
4. The collection includes:
   - All 6 required endpoints + Health Check
   - A **Create Expense** request whose test script automatically stores `expenseId` for the Get-by-ID, Update, and Delete requests — run them **in order** to test the full CRUD lifecycle
   - A pre-built **400 Validation Error** request to verify error handling
5. Click **Send** on each request and verify status codes and JSON responses.

---

## Automated Testing & Verification

### Backend Integration Tests (`node:test`)
From the `backend` folder, run:
```bash
npm test
```
These tests use an **isolated temporary data file** (never touches your real `expenses.json`) and verify:
1. Health check returns `200`.
2. Seeding + JSON persistence on disk.
3. `POST` creates & persists an expense (`201`).
4. Invalid payloads (empty/oversized title, zero/negative/NaN amounts, invalid category, impossible dates like `2026-02-30`, malformed JSON, >300 char description) all return `400` with field `errors`.
5. `GET /:id` returns `404` for unknown IDs.
6. `PUT /:id` updates valid records, rejects invalid ones (`400`), and returns `404` for missing IDs (checked before body validation).
7. `DELETE /:id` deletes (`200`) and returns `404` on repeat deletes.
8. Query filters (`search`, `category`, `date`, `sortBy`, `order`) return accurate results.
9. `GET /api/analytics/summary` aggregates match exact mathematical sums and category totals.
10. Unknown API routes return JSON `404`.

### End-to-End Verification Performed
The application was also verified in **Microsoft Edge** via automated browser testing:
- Dashboard KPIs, charts, and recent transactions match live `/api/analytics/summary` values.
- Full UI CRUD lifecycle (Add → Edit → Cancel-delete → Confirm-delete) persisted on the backend and returned `404` after deletion.
- Client-side validation, inline error messages, toasts, and modal Escape/backdrop closing.
- Search, category filter, date filter, sort dropdown & sortable headers, and filtered empty state.
- Analytics 6/12-month toggle and true empty-database screens.
- Offline simulation (blocking `/api` network calls) renders the "Cannot connect to the SmartSpend server" screen, and clicking **Retry Connection** recovers cleanly once the server is reachable — confirming **no fake success responses**.
- Responsive layouts checked with zero horizontal overflow and zero overlapping elements at **1440px**, **820px**, **768px**, **390px**, and **360px** widths.

---

## Screenshots

| Desktop Dashboard | Transactions |
|---|---|
| ![Desktop Dashboard](screenshots/01-dashboard-desktop.png) | ![Transactions](screenshots/02-expenses-desktop.png) |

| Analytics | Add Expense Modal |
|---|---|
| ![Analytics](screenshots/03-analytics-desktop.png) | ![Add Expense](screenshots/05-add-expense-modal.png) |

| Tablet View | Mobile Dashboard |
|---|---|
| ![Tablet](screenshots/04-dashboard-tablet.png) | ![Mobile Dashboard](screenshots/08-dashboard-mobile.png) |

---

## Configuration & Data Management

- **Changing currency:** Currency defaults to Indian Rupees (`INR`, `₹`) using `en-IN` formatting. To change it, edit `CURRENCY` in `frontend/src/constants.js` (and the `₹` prefix in `ExpenseForm.jsx` if desired).
- **Ports:**
  - Backend port defaults to `5000` (`PORT` environment variable overrides it — if changed, also update the proxy target in `frontend/vite.config.js`).
  - Frontend dev port is `5173`.
- **Demo seed data:** On first run, `backend/data/expenses.json` is populated with realistic sample expenses across the current and previous 5 months so charts look meaningful immediately.
- **Resetting data:**
  - To start from a **blank slate**, stop the backend and replace the contents of `backend/data/expenses.json` with `[]` (or delete all expenses in Postman/UI), then restart the backend.
  - To **re-seed demo data**, stop the backend, delete `backend/data/expenses.json`, and start the backend again — it regenerates automatically.
- **Data safety in storage:** Writes are serialized through an internal promise queue and written to a temporary file first, then atomically renamed — preventing half-written JSON files or lost updates from concurrent requests.
