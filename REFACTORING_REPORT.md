# SmartSpend — Refactoring Report

**Project:** SmartSpend – Personal Expense Tracker (React 19 + Vite, Node.js + Express 5, JSON file persistence)
**Phase:** Phase 3 — Code Refactoring & Documentation
**Date:** 29 December 2026
**Companion documents:** [`DEBUGGING_REPORT.md`](./DEBUGGING_REPORT.md) · [`PAIR_PROGRAMMING_REPORT.md`](./PAIR_PROGRAMMING_REPORT.md) · [`README.md`](./README.md)

---

## Table of Contents

1. [Refactoring Philosophy & Ground Rules](#1-refactoring-philosophy--ground-rules)
2. [Goals → Changes → Evidence Summary Matrix](#2-goals--changes--evidence-summary-matrix)
3. [Directory Structure — Before and After](#3-directory-structure--before-and-after)
4. [Detailed Refactoring Log (RF-01 to RF-12)](#4-detailed-refactoring-log)
5. [What Was Deliberately Left Unchanged (No Unnecessary Rewrite)](#5-what-was-deliberately-left-unchanged-no-unnecessary-rewrite)
6. [Behavior Preservation & Compatibility Contracts](#6-behavior-preservation--compatibility-contracts)
7. [Post-Refactoring Verification (Actually Executed)](#7-post-refactoring-verification-actually-executed)
8. [Updated README & Developer Documentation](#8-updated-readme--developer-documentation)

---

## 1. Refactoring Philosophy & Ground Rules

Phase 2 fixed 13 reproduced bugs and verified all Phase 1 features and API endpoints. Phase 3 cleaned up the resulting code **without changing what the application does**, following five strict rules:

1. **Preserve observable behavior.** Every URL, HTTP status code, JSON response shape, validation message, DOM class/selector contract, label (`Dashboard`, `Transactions`, `Analytics`), and currency format (`₹`, `en-IN`) was treated as a contract and protected by tests.
2. **No unnecessary rewrite.** Working modules (`src/db.js` atomic queue, `src/seedData.js`, chart components `CategoryDonutChart` / `MonthlyBarChart` / `Sparkline`, `ToastProvider`, CSS design tokens) were kept in place and improved locally rather than replaced by new frameworks or libraries.
3. **Zero new dependencies.** No packages were added to `backend/package.json` or `frontend/package.json`. Refactoring and testing use only existing runtime libraries and Node's built-in `node:test` / `node:assert` runner (`node --test tests/*.test.js`).
4. **Pure functions for business rules.** Filtering, sorting, money math, and monthly-series computation are plain functions with no DOM/Express/React dependencies, so they can be unit-tested in milliseconds with `node --test`.
5. **Verify after refactoring, not just before.** Every refactor step was re-checked with unit tests, `vite build`, live API tests, a real browser suite, the full E2E suite, and a layout audit.

---

## 2. Goals → Changes → Evidence Summary Matrix

| Phase 3 Goal | Refactoring Entries | What changed (summary) | Verification evidence |
|---|---|---|---|
| **1. Remove code duplication** | RF-02, RF-03, RF-05, RF-06 | Shared `money.js` helpers (client & server), shared `httpResponses.js` envelopes, shared `ExpenseActions` component (replaced 3 button blocks), single `NAV_ITEMS` array for 3 layout components, `runMutationWithRefresh` in `useExpenses` (replaced 3 mutation+refresh blocks), shared `Modal` shell for both dialogs | Static read-through + 56 unit tests + 49 browser checks + 10 E2E groups |
| **2. Extract reusable components** | RF-05, RF-08 | New `ExpenseActions.jsx` (`variant="icon" | "button"`) and `ErrorBoundary.jsx`; consolidated reusable `Modal` (`dismissible`, `useId` titleId) used by `ExpenseForm` and `ConfirmDialog`; continued reuse of `StatCard`, `EmptyState`, `Skeletons`, `CategoryBadge`, `CategoryIcon`, `CategoryDonutChart`, `MonthlyBarChart` | Browser suite verifies Dashboard 3 KPIs, Transactions desktop table + mobile cards, and Analytics render identically; `run-e2e.cjs` 12 screenshots regenerated |
| **3. Improve naming** | RF-06, RF-10 | `submitting` prop (instead of mixed saving flags) owned by `isSaving` in `App.jsx`, `dismissible` on `Modal`, `submitting`/`isDeleting` on dialogs, `compareNewestFirst`, `sortByNewest`, `hasActiveFilters`, `isRealISODate` (client) / `isValidISODate` (server), `getRelativeDateISO`, `runMutationWithRefresh`, `{ record, refreshed }` return shape | Unit tests and grep review of all call sites; 0 broken imports (`vite build` passes) |
| **4. Separate business logic from UI** | RF-01, RF-04 | Express routes reduced to thin 1-line mappings → controllers orchestrate HTTP, services/utils hold pure rules (`expenseQueryService.js`, `analytics.js`, `validation.js`). React views delegate to pure `utils/expenseFilters.js` (`queryExpenses`, `filterExpenses`, `sortExpenses`, `sumExpenses`, `hasActiveFilters`) and `utils/analytics.js` (`buildMonthlySeries`, `computeRangeStats`, `computeMonthTrend`) | `expenseQueryService` and `queryExpenses` unit-tested directly without Express/React; client/server sort parity verified live and in browser (`identicalOrder: true`) |
| **5. Improve error handling** | RF-07, RF-08 | Central `request()` wrapper with 15s `AbortController` timeout, caller `AbortSignal` forwarding, `ApiError(status, errors)` normalization, non-JSON guard; `useExpenses` response-shape validation (`isValidSummaryPayload` + `Array.isArray`) and `{ record, refreshed }` partial-sync signal; `ErrorBoundary` mounted in `main.jsx`; backend global error middleware (`400` malformed JSON, `413` payload too large, `404` unknown API route, generic `500` with server-side-only stack logging) | `expenseApi.test.js` (6 tests), `regression.test.js` (11 tests), browser Sections C, G, H, I (49/49 pass), corrupted-file & offline E2E tests |
| **6. Organize files** | RF-01, RF-04, RF-08 | Clear layered folders on both sides: `backend/src/{controllers,routes,services,utils}` and `frontend/src/{api,components/{analytics,charts,dashboard,expenses,layout,ui},hooks,styles,utils}`; tests grouped in `backend/tests/` (3 files) and `frontend/tests/` (5 files) | Directory listing in Section 3 matches disk 1:1; relative imports verified by `node --test` and `vite build` |
| **7. Remove unused imports / dependencies** | RF-11 | Zero dependencies added or removed unnecessarily; built-in `node:test` used instead of adding a test framework; automated static sweep across **46 source files** found 1 unused `sendError` require in `expenseController.js` → removed → **0 unused imports/requires** remain | `check-unused-imports.cjs` scan: `Scanned 46 source files. Unused imports/requires found: 0` |
| **8. Make API responses consistent** | RF-03 | Every controller and middleware uses `res.status(...).json(...)` with shared envelopes: success resources are clean expense/summary JSON; all errors are `{ message }` or `{ message, errors }` (`400` validation, `400` body/JSON, `404` not found/route, `413` size, `500` internal) | Live API matrix (`DEBUGGING_REPORT.md` Section 5.2) + Postman collection 15/15 requests & 30/30 assertions pass |
| **9. Meaningful comments** | RF-10 | Concise JSDoc headers on every module and exported function explaining *invariants* (e.g. epsilon compensation reason, paise math reason, direction-independent tie-break rule, write-queue single-process scope, `dismissibleRef` reason) and non-obvious decisions; `BUG-xx` traceability comments only where they clarify non-obvious guards | Source review; comments verified accurate against code behavior (no stale comments left claiming old behavior) |

---

## 3. Directory Structure — Before and After

"Before" below is the pre-refactoring layout (after initial project creation, before Phase 2/3 restructuring); "After" is the exact current tree on disk (excluding `node_modules/` and `dist/`).

### Backend

**Before:**
```text
backend/
├── app.js                     # App wiring + permissive default cors() + inline error handling
├── server.js                  # app.listen(PORT) without awaiting data-file init
├── package.json               # No "test" script
├── data/
│   └── expenses.json
└── src/
    ├── analytics.js           # Analytics math with inline rounding & inline sort
    ├── constants.js
    ├── db.js                  # JSON store (rewrote file even on 404 mutations)
    ├── seedData.js
    ├── validation.js          # Number()/Math.round based amount validation
    └── routes/
        ├── expenseRoutes.js   # Thick routes: HTTP handling + inline filter/sort logic
        └── analyticsRoutes.js # Inline handler calling db + computeAnalyticsSummary
```
*(No automated test suite existed in `backend/tests/`.)*

**After (current):**
```text
backend/
├── app.js                     # createApp(): CORS allowlist, security headers, 100kb JSON limit, 404/error middleware
├── server.js                  # Entry point: awaits ensureDataFile(), EADDRINUSE message, SIGINT/SIGTERM graceful shutdown
├── package.json               # "test": "node --test tests/*.test.js" (deps unchanged: express, cors)
├── data/
│   └── expenses.json          # Canonical 32-record seed
├── src/
│   ├── constants.js           # CATEGORIES, LIMITS (TITLE_MAX 100, DESCRIPTION_MAX 300, AMOUNT_MAX 10000000)
│   ├── validation.js          # validateExpensePayload(), isValidISODate() — pure input rules
│   ├── analytics.js           # computeAnalyticsSummary() — pure aggregates (paise sums + roundCurrency)
│   ├── db.js                  # Persistence only: writeQueue, atomic temp+rename w/ retry, wx seeding, no-op 404 skips write
│   ├── seedData.js            # buildSeedExpenses() (32 canonical seed records, unchanged)
│   ├── controllers/
│   │   ├── expenseController.js    # listExpenses, getExpenseById, createExpense, updateExpense, deleteExpense
│   │   └── analyticsController.js  # getAnalyticsSummary
│   ├── routes/
│   │   ├── expenseRoutes.js   # 5 thin declarative router.METHOD(path, handler) lines
│   │   └── analyticsRoutes.js # 1 thin route line: router.get('/summary', getAnalyticsSummary)
│   ├── services/
│   │   └── expenseQueryService.js  # Pure queryExpenses(), compareNewestFirst(), sortByNewest(), SORT_FIELDS
│   └── utils/
│       ├── money.js           # AMOUNT_PATTERN, roundCurrency(), toPaise(), sumAmounts() (CJS)
│       └── httpResponses.js   # sendError(), sendValidationError(), sendNotFound() + shared message constants
└── tests/
    ├── api.test.js            # 10 end-to-end HTTP tests against createApp() on ephemeral ports
    ├── regression.test.js     # 11 regression tests (BUG-01..BUG-06, concurrency, sort, security headers)
    └── units.test.js          # 7 pure unit tests (money, validation, analytics, queryExpenses)
```

### Frontend

**Before:**
```text
frontend/
├── index.html
├── vite.config.js
├── package.json               # No "test" script
└── src/
    ├── main.jsx               # Rendered <App /> without ErrorBoundary
    ├── App.jsx                # Inline modal/save/delete state & toast handling
    ├── constants.js           # Categories & limits (no NAV_ITEMS, no CURRENCY object)
    ├── api/
    │   └── expenseApi.js       # Basic fetch wrapper without timeout/AbortSignal forwarding
    ├── hooks/
    │   ├── useExpenses.js      # Unsequenced fetchAll, swallowed refresh failures, no shape guard
    │   └── useToast.jsx
    ├── utils/
    │   ├── formatters.js
    │   └── validation.js      # Number()-based amount check, basic date regex
    ├── styles/
    │   └── index.css
    └── components/
        ├── analytics/Analytics.jsx       # Inline monthly series & stats math + wrong bar width formula
        ├── charts/CategoryDonutChart.jsx
        ├── charts/MonthlyBarChart.jsx
        ├── charts/Sparkline.jsx
        ├── dashboard/Dashboard.jsx       # Inline monthly/trend math + inline Edit/Delete buttons
        ├── expenses/CategoryBadge.jsx
        ├── expenses/CategoryIcon.jsx
        ├── expenses/ExpenseForm.jsx      # Local submitting state, min="0"
        ├── expenses/ExpensesView.jsx     # Inline filter/sort/total logic + inline Edit/Delete buttons
        ├── expenses/ExpenseTable.jsx     # Inline Edit/Delete buttons in 3 places (table & mobile cards)
        ├── expenses/FilterBar.jsx
        ├── layout/MobileNav.jsx          # Hardcoded nav items duplicated from Sidebar
        ├── layout/Sidebar.jsx            # Hardcoded nav items
        ├── layout/Topbar.jsx             # Hardcoded title/subtitle switch
        └── ui/Modal.jsx, ConfirmDialog.jsx, EmptyState.jsx, Skeletons.jsx, StatCard.jsx
```
*(No automated unit test suite existed in `frontend/tests/`.)*

**After (current):**
```text
frontend/
├── index.html
├── vite.config.js             # Proxies /api -> http://localhost:5000 in dev
├── package.json               # "test": "node --test tests/*.test.js" (deps unchanged)
└── src/
    ├── main.jsx               # Mounts <StrictMode><ErrorBoundary><ToastProvider><App /></ToastProvider></ErrorBoundary></StrictMode>
    ├── App.jsx                # Coordinates views, modals, toasts; isSaving / isDeleting state & partial-sync UX
    ├── constants.js           # CATEGORIES, CATEGORY_NAMES, getCategoryMeta, LIMITS, SORT_OPTIONS, CURRENCY, NAV_ITEMS
    ├── api/
    │   └── expenseApi.js       # ApiError, request(endpoint, options, timeoutMs), DEFAULT_TIMEOUT_MS, expenseApi
    ├── hooks/
    │   ├── useExpenses.js      # latestRequestIdRef race guard, shape guard, runMutationWithRefresh, { record, refreshed }
    │   └── useToast.jsx        # ToastProvider + useToast (info/success/error variants, role="alert" on errors)
    ├── utils/
    │   ├── money.js            # AMOUNT_PATTERN, roundCurrency(), toPaise(), sumAmounts() (ESM, mirrors backend)
    │   ├── expenseFilters.js   # Pure filter/sort/search/total logic (DEFAULT_FILTERS, queryExpenses, ...)
    │   ├── analytics.js        # Pure buildMonthlySeries(), computeRangeStats(), computeMonthTrend()
    │   ├── formatters.js       # formatCurrency, formatCompactCurrency, formatDate, getTodayISO, getRelativeDateISO, ...
    │   └── validation.js       # validateExpenseForm(), isRealISODate() (strict parity with server rules)
    ├── styles/
    │   └── index.css          # Pure CSS3 tokens & component classes (sidebar overflow, char-counter-over, mobile cards)
    └── components/
        ├── analytics/Analytics.jsx
        ├── charts/CategoryDonutChart.jsx
        ├── charts/MonthlyBarChart.jsx
        ├── charts/Sparkline.jsx
        ├── dashboard/Dashboard.jsx
        ├── expenses/CategoryBadge.jsx
        ├── expenses/CategoryIcon.jsx
        ├── expenses/ExpenseActions.jsx   # NEW: shared Edit/Delete action buttons (icon & button variants)
        ├── expenses/ExpenseForm.jsx
        ├── expenses/ExpensesView.jsx
        ├── expenses/ExpenseTable.jsx
        ├── expenses/FilterBar.jsx
        ├── layout/MobileNav.jsx
        ├── layout/Sidebar.jsx
        ├── layout/Topbar.jsx
        └── ui/
            ├── ConfirmDialog.jsx
            ├── EmptyState.jsx
            ├── ErrorBoundary.jsx         # NEW: top-level render crash containment + recovery UI
            ├── Modal.jsx
            ├── Skeletons.jsx
            └── StatCard.jsx
└── tests/                     # NEW: 5 native node:test suites (28 tests total)
    ├── expenseFilters.test.js # 7 tests
    ├── analytics.test.js      # 4 tests
    ├── validation.test.js     # 6 tests
    ├── money-formatters.test.js # 5 tests
    └── expenseApi.test.js     # 6 tests
```

---

## 4. Detailed Refactoring Log

### RF-01 — Thin routes, explicit controllers, pure service layer (Backend)

- **Problem before:** `src/routes/expenseRoutes.js` mixed three responsibilities in one file: Express routing declarations, HTTP request/response/status logic, and domain query logic (filtering by `search`/`category`/`date` and sorting by `sortBy`/`order`). This made filter/sort logic hard to unit-test without starting an Express server and contributed to BUG-04 (the route's ad-hoc sort diverged from `recentTransactions` in `analytics.js`). `analyticsRoutes.js` also contained its handler inline.
- **Refactoring performed:**
  - `backend/src/routes/expenseRoutes.js` now contains **only** 5 declarative bindings:
    `router.get('/', listExpenses)`, `router.get('/:id', getExpenseById)`, `router.post('/', createExpense)`, `router.put('/:id', updateExpense)`, `router.delete('/:id', deleteExpense)`.
  - `backend/src/routes/analyticsRoutes.js` contains only `router.get('/summary', getAnalyticsSummary)`.
  - Created `backend/src/controllers/expenseController.js` (`listExpenses`, `getExpenseById`, `createExpense`, `updateExpense`, `deleteExpense`) and `backend/src/controllers/analyticsController.js` (`getAnalyticsSummary`). Every async controller follows one uniform pattern: `try { ... res.status(...).json(...); } catch (err) { next(err); }` — eliminating repeated try/catch boilerplate drift and ensuring every unexpected error flows to the central error middleware.
  - Extracted pure query logic into `backend/src/services/expenseQueryService.js`:
    - `SORT_FIELDS = ['date', 'amount', 'title']`
    - `compareNewestFirst(a, b)` (date desc, then `createdAt` desc)
    - `sortByNewest(expenses)` (returns a new array — also imported by `src/analytics.js` for `recentTransactions`, eliminating the duplicate sort comparator between route and analytics!)
    - `queryExpenses(expenses, query)` (pure filtering + sorting on `search` across title OR description, `category` with `''`/`'All'` pass-through, exact `date`, `sortBy` whitelist fallback to `'date'`, `order` fallback to `'desc'`, and direction-independent `compareNewestFirst` tie-breaks).
- **Why this is better:** Express `req`/`res` objects never leak into business rules; `queryExpenses` is unit-tested directly in `tests/units.test.js`; `analytics.js` and the list endpoint now physically share `sortByNewest` / `compareNewestFirst` so BUG-04's ordering mismatch cannot recur by copy-paste drift.
- **Behavior preserved:** Identical URLs, status codes, query parameter names, and JSON response bodies (verified live).

---

### RF-02 — Single source of truth for currency math & amount pattern (Both tiers)

- **Problem before:** Rounding was done ad hoc with `Math.round(x * 100) / 100` in validation and analytics; sums were accumulated in floating-point rupees; formatters did their own rounding. This caused BUG-03 (`1.005 → 1`) and inconsistent acceptance of sub-paise/hex inputs.
- **Refactoring performed:**
  - Created `backend/src/utils/money.js` (CommonJS) and `frontend/src/utils/money.js` (ES module) exporting the **exact same algorithms**:
    - `AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/` — one shared lexical definition of a valid plain-decimal amount used by both validators.
    - `toPaise(value)` — converts to integer paise via `Math.round(num * 100)`.
    - `sumAmounts(amounts)` — sums in **integer paise** and divides by `100` once at the end.
    - `roundCurrency(value)` — epsilon-compensated rounding:
      `compensation = Math.sign(scaled) * Number.EPSILON * Math.abs(scaled) * 2`, `Math.round(scaled + compensation) / 100`.
  - Replaced duplicated arithmetic in `backend/src/validation.js`, `backend/src/analytics.js` (all category totals, monthly buckets, and total sums accumulate integer paise via `toPaise` and convert to rupees once via `/ 100`; averages use the shared `roundCurrency`; `recentTransactions` uses shared `sortByNewest`), `frontend/src/utils/validation.js`, and `frontend/src/utils/expenseFilters.js` (`sumExpenses` via `sumAmounts`).
- **Why this is better:** A single formula defines money correctness per tier, with a clear comment explaining *why* epsilon compensation is needed (`1.005 * 100 === 100.49999999999999`). Two modules are intentionally kept as a CJS and an ESM copy because backend (`"type": "commonjs"`) and frontend (`"type": "module"`) have different module systems and separate `package.json` roots — sharing one physical file across package boundaries would break `npm start` or Vite's root confinement without workspace tooling. Parity is enforced by mirror unit tests on both sides (`units.test.js` and `money-formatters.test.js`).
- **Verification:** `roundCurrency(1.005) === 1.01`, `roundCurrency(2.675) === 2.68`, `sumAmounts([0.1, 0.2]) === 0.3` pass on both tiers.

---

### RF-03 — Consistent API response envelopes via shared helpers (`httpResponses.js`)

- **Problem before:** Error responses were constructed inline in multiple places (`res.status(400).json({...})`, `res.status(404).json(...)`) with slightly different message strings or shapes depending on the branch, and middleware errors relied on Express defaults in some paths.
- **Refactoring performed:**
  - Created `backend/src/utils/httpResponses.js` exporting:
    - `VALIDATION_ERROR_MESSAGE = 'Validation failed. Please fix the highlighted fields.'`
    - `NOT_FOUND_MESSAGE = 'Expense not found with the given ID.'`
    - `sendError(res, status, message, errors)` → sends `{ message }` or `{ message, errors }` (omits `errors` key when undefined so payloads are minimal and predictable).
    - `sendValidationError(res, errors)` → `400` with `VALIDATION_ERROR_MESSAGE`.
    - `sendNotFound(res, message = NOT_FOUND_MESSAGE)` → `404` with `NOT_FOUND_MESSAGE`.
  - Controllers now call `sendValidationError(res, errors)`, `sendNotFound(res)`, and `res.status(200/201).json(record)` consistently.
  - `backend/app.js` centralizes non-controller HTTP errors using the same `sendError` helper:
    - Malformed JSON (`err.type === 'entity.parse.failed'` or `SyntaxError` with `status === 400`) → `400` `{ message: 'Invalid JSON payload in request body.' }`
    - Oversized body (`err.type === 'entity.too.large'`) → `413` `{ message: 'Request payload is too large.' }`
    - Unknown API routes (`app.use('/api', ...)`) → `404` `{ message: 'API endpoint not found: <METHOD> <URL>' }`
    - Catch-all error middleware → logs `[Server Error]` with stack **only on server console**, responds `500` `{ message: 'Internal server error while processing your request.' }`.
- **Verification:** Postman collection items 11–15 assert these exact envelopes (`.eql` / `.include`) and all 30 assertions pass live; `regression.test.js` asserts `errors` shape and `500` no-leak behavior.

---

### RF-04 — Extract pure business logic out of React components

- **Problem before:** `ExpensesView.jsx`, `Dashboard.jsx`, and `Analytics.jsx` embedded filtering, sorting, total calculation, month-bucket construction, and trend calculations directly inside JSX components (inside `useMemo` or inline expressions). This mixed "what to compute" with "how to render" and made it impossible to run `node --test` on those rules without a browser or DOM.
- **Refactoring performed:**
  - **New `frontend/src/utils/expenseFilters.js`** — pure functions with no React imports:
    - `DEFAULT_FILTERS = { search: '', category: '', date: '', sort: 'date-desc' }`
    - `hasActiveFilters(filters)` — single predicate for showing chips / "Clear All Filters" vs "Add Your First Expense".
    - `compareNewestFirst(a, b)` — same canonical tie-break rule as backend.
    - `filterExpenses(expenses, filters)` — case-insensitive `.includes()` on `title` OR `description` (trimmed search term; no `RegExp` from user input → no ReDoS), exact `category` and `date` match.
    - `sortExpenses(expenses, sortKey)` — supports `'date-desc'`, `'date-asc'`, `'amount-asc'`, `'amount-desc'` with direction-independent `compareNewestFirst` tie-breaks; never mutates input array.
    - `queryExpenses(expenses, filters)` — composes `filterExpenses` + `sortExpenses` in one call for views.
    - `sumExpenses(expenses)` — paise-exact total via `sumAmounts` for `.filter-total-text`.
  - **New `frontend/src/utils/analytics.js`** — pure analytics helpers:
    - `buildMonthlySeries(expenses, monthsCount, referenceDate = new Date())` — builds `N` chronological month buckets (`YYYY-MM` key, short `label`, `fullLabel`, paise-exact `total`, `count`, `isCurrentMonth`), including zero-spend months; used for both the 6-month and 12-month analytics ranges.
    - `computeRangeStats(monthlyData = [])` — computes paise-exact range total, epsilon-safe monthly average (`roundCurrency`), and peak month.
    - `computeMonthTrend(currentMonthExpenses, previousMonthExpenses)` — safe month-over-month percentage that handles a `0` baseline without `NaN`/`Infinity`.
  - Updated `ExpensesView.jsx`, `Dashboard.jsx`, and `Analytics.jsx` to call these helpers and focus on layout, formatting, and event wiring. `FilterBar.jsx` uses `SORT_OPTIONS` from `constants.js` so dropdown values and `expenseFilters.js` sort keys never drift.
- **Verification:** `frontend/tests/expenseFilters.test.js` (7 tests) and `frontend/tests/analytics.test.js` (4 tests) pass; browser checks confirm 6-month and 12-month views, filter chips, `.filter-total-text` (`₹12,409` for Food with probe), and sort parity with the server API all match.

---

### RF-05 — Extract reusable components and single-source navigation metadata

- **Problem before:**
  1. Edit/Delete action buttons (icon `<Pencil>`/`<Trash2>` buttons and mobile text `<button>` variants, each with slightly different classes and `aria-label` patterns) were duplicated in three places across `Dashboard.jsx` and `ExpenseTable.jsx`.
  2. Navigation definitions (`id`, label, icon, page subtitle) were hardcoded separately in `Sidebar.jsx`, `MobileNav.jsx`, and `Topbar.jsx` — so renaming or reordering a tab required editing 3 files and risked label drift (a classic maintainability hazard).
- **Refactoring performed:**
  - **Created `frontend/src/components/expenses/ExpenseActions.jsx`** with props `{ expense, onEdit, onDelete, variant = 'icon', iconSize = 16, editTitle, deleteTitle }`:
    - `variant="button"` renders `.btn-outline-sm` / `.btn-outline-sm.danger` text+icon buttons for mobile cards.
    - `variant="icon"` renders icon buttons with the exact `title` tooltips and `aria-label={`Edit expense ${expense.title}`}` / `Delete expense ${expense.title}`.
    - Used in Dashboard recent transactions (`icon`, `iconSize={15}`), Transactions desktop table (`icon`, `iconSize={16}`), and mobile cards (`button`) — **3 duplicated blocks replaced by 1 tested component**.
  - **Added `NAV_ITEMS` to `frontend/src/constants.js`** — each entry `{ id, label, subtitle, icon, tone }` with ids `'dashboard'`, `'expenses'`, `'analytics'` and labels `'Dashboard'`, `'Transactions'`, `'Analytics'`. Now consumed by:
    - `Sidebar.jsx` (`NAV_ITEMS.map(...)` → `.nav-item` with `title={item.label}`)
    - `MobileNav.jsx` (`NAV_ITEMS.map(...)` → `.mobile-nav-item` `<span>{item.label}</span>`)
    - `Topbar.jsx` (`NAV_ITEMS.find((item) => item.id === activeView)` → `.page-title` and subtitle)
  - Also exported `CURRENCY = { code: 'INR', locale: 'en-IN', symbol: '₹' }` and `CATEGORY_NAMES` from `constants.js` so currency and category lists come from one place (client `CATEGORY_NAMES` matches backend `CATEGORIES`).
- **Verification:** Browser checks confirm Sidebar `.nav-item` titles, MobileNav labels `["Dashboard","Transactions","Analytics"]`, Topbar `.page-title` `"Transactions"`, Dashboard 5 recent rows with working Edit/Delete buttons, mobile `.expense-mobile-card` buttons, and `run-e2e.cjs` tablet `.nav-item[title="Dashboard"]` navigation — all PASS.

---

### RF-06 — Clarify hook & state ownership responsibilities and naming

- **Problem before:** `useExpenses` mixed loading flags and let callers guess whether an error belonged to the initial load, a refresh, or a mutation. `App.jsx` and `ExpenseForm` had overlapping responsibility for whether a save was in flight (contributing to BUG-07 where the modal closed mid-save). Mutations had three nearly identical `try { await api...; await fetchAll(); toast... } catch { ... }` blocks in `App.jsx` or the hook.
- **Refactoring performed:**
  - **`useExpenses()` (`frontend/src/hooks/useExpenses.js`)** now exposes a clean, documented contract:
    - Data/state: `{ expenses, summary, loading, refreshing, error }`
      - `loading` = initial blocking load (drives `DashboardSkeleton` vs content)
      - `refreshing` = subsequent non-blocking refresh (drives Topbar `.refresh-btn` spinner state without blanking current cards)
      - `error` = current fetch/shape error (`null` when healthy; drives `.server-error-card` on initial load vs `.inline-error-banner` when data exists)
    - Actions: `{ refresh, addExpense, editExpense, removeExpense }`
  - Extracted internal helpers inside `useExpenses.js`:
    - `isValidSummaryPayload(value)` — shape guard separating validation from fetch mechanics.
    - `fetchAll({ silent } = {})` — monotonic `requestId` sequencing via `latestRequestIdRef`, unmount invalidation, returns `Promise<boolean>` (`true` only when committed fresh data).
    - `runMutationWithRefresh(mutationFn)` — one shared wrapper used by `addExpense`, `editExpense`, and `removeExpense`: runs the API write (throws `ApiError` on write failure, clearing stale `error` state appropriately), then runs `fetchAll({ silent: true })` and returns **`{ record, refreshed }`** so callers can distinguish full sync from partial sync.
  - **`App.jsx`** owns modal open/close state and global mutation status explicitly:
    - `isSaving` → passed as `submitting={isSaving}` to `ExpenseForm` and `dismissible={!isSaving}` to `Modal`; `isDeleting` → passed to `ConfirmDialog` (which uses `dismissible={!isDeleting}`).
    - Single `handleSaveExpense` handles both Add and Edit by branching on `editingExpense` and selecting the right success/partial-sync message pair, removing duplicated modal-close + toast logic.
    - `ExpenseForm` prop named `submitting` (clear presentational meaning: disables buttons, shows saving label, blocks duplicate submit via `if (submitting) return;`).
  - **`Modal.jsx`** prop named `dismissible` (boolean, default `true`) — self-documenting vs cryptic flags, stored in `dismissibleRef` so keyboard listeners never go stale while keeping the effect dependency array minimal (`[isOpen]`).
- **Verification:** `post-fix-browser.cjs` Sections A, B, C (modal lock & error propagation, stale fetch race guard, partial-sync info toast + retry banner) all pass, plus E2E Add/Edit/Delete UI flows.

---

### RF-07 — Isolate HTTP transport concerns in `api/expenseApi.js`

- **Problem before:** `expenseApi.js` built URLs and parsed JSON inline per method with inconsistent error messages for non-JSON responses (e.g., an HTML proxy error page causing `response.json()` to throw a raw `SyntaxError` that surfaced to users as `"Unexpected token '<'..."`), had no timeout handling, and ignored caller cancellation signals.
- **Refactoring performed:**
  - Single exported `request(endpoint, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS)` handles **all** transport details once:
    - Normalizes `BASE_URL` from `import.meta.env?.VITE_API_URL || '/api'` (trailing slashes stripped with `.replace(/\/$/, '')`), so `/api` works via Vite proxy in dev and `VITE_API_URL` works in split deployments.
    - Uses `DEFAULT_TIMEOUT_MS = 15000` `AbortController` timer, forwards external `options.signal` (`forwardExternalAbort`), and cleans up timer + event listener in `finally` (no leaked listeners or dangling timers).
    - Only sets `'Content-Type': 'application/json'` when `restOptions.body` is present (avoids triggering unnecessary CORS preflights on body-less `GET`/`DELETE` requests — a nice side benefit for allowlist CORS!).
    - Reads `await response.text()` first and parses JSON safely: non-JSON bodies throw `ApiError('Unexpected response from the server.', response.status)` instead of an opaque JSON parse crash.
    - Non-`ok` responses throw `new ApiError(data?.message || \`Request failed with status ${response.status}.\`, response.status, data?.errors || null)` — preserving server `message` and field `errors` so `ExpenseForm` can highlight exact fields.
    - Maps `AbortError` → `ApiError('The request was cancelled.', 0)` (if external signal aborted) or `ApiError('The request timed out. Please check your connection and try again.', 0)` (if timer fired), and other network errors → `ApiError('Cannot reach the server. Please make sure the backend is running on port 5000.', 0)`.
  - `expenseApi` exposes clean resource methods all delegating to `request` and accepting an optional `timeoutMs` last parameter: `getExpenses(params, timeoutMs)` (builds `URLSearchParams`), `getExpense(id, timeoutMs)` (`encodeURIComponent(id)` on every ID path segment to prevent path injection), `createExpense`, `updateExpense`, `deleteExpense`, `getAnalyticsSummary`, `healthCheck`.
- **Verification:** 6 unit tests in `expenseApi.test.js` (query encoding, 400 `ApiError` with `errors`, non-JSON HTML body, network failure, timeout abort, caller `AbortSignal` cancel) + real browser Section H pass.

---

### RF-08 — Component composition for dialogs, error containment, and reusable UI primitives

- **Problem before:** Modal shell behavior (Escape handling, backdrop click, scroll locking, title IDs) was intertwined with form logic; there was no error boundary above `<App />`; `ConfirmDialog` had a dead close button on its shared modal shell.
- **Refactoring performed:**
  - **`Modal.jsx`** is a clean, reusable presentational shell: overlay structure with `.modal-backdrop` / `.modal-panel`, accessible `role="dialog"`, `aria-modal="true"`, `aria-labelledby={titleId}` using React `useId()` (so multiple or nested usages never collide on duplicate DOM ids) while keeping the `.modal-title` class for styling/tests, `.modal-close-btn` with `aria-label="Close dialog"` (disabled when `!dismissible`, with tooltip `"Please wait — saving in progress"` while locked), Escape, backdrop `onMouseDown`, and close-button clicks all guarded by `dismissibleRef.current`, a Tab focus trap, focus restoration on close, and body scroll lock with cleanup.
  - **`ExpenseForm.jsx`** and **`ConfirmDialog.jsx`** both compose `<Modal>` rather than re-implementing overlays — `ConfirmDialog` passes `onClose={onCancel}` together with `dismissible={!isDeleting}` (plus `disabled={isDeleting}` on Cancel) so Escape, backdrop, Cancel, and the X button are all consistently disabled during deletion and consistently active otherwise.
  - **`ErrorBoundary.jsx`** (new in `components/ui/`) — class component with `getDerivedStateFromError` and `componentDidCatch`, rendering a styled `.card.server-error-card` (`role="alert"`) with clear recovery buttons (**Try Again** resets boundary state; reload button reloads the page). Mounted in `main.jsx` as the outermost boundary inside `<StrictMode>` (wrapping `<ToastProvider><App /></ToastProvider>`) so any unforeseen render exception anywhere in the tree shows a recoverable screen instead of a blank white page.
  - Retained and consistently reused existing UI primitives: `StatCard` (all KPI cards on Dashboard & Analytics), `EmptyState` (empty DB vs filtered-empty states with distinct CTAs), `Skeletons.jsx` (`DashboardSkeleton` named export), `CategoryBadge`, `CategoryIcon`, and the pure-SVG chart components (`CategoryDonutChart`, `MonthlyBarChart`, `Sparkline`).
- **Verification:** Browser Sections A (dialogs), G (`null` shape guard + Retry recovery, 0 uncaught page errors), J (delete Cancel/Confirm + empty-state CTAs), E2E empty-database tests, and layout audits pass.

---

### RF-09 — Environment configuration & constants hygiene

- **Backend (`backend/src/constants.js`, `app.js`, `db.js`, `server.js`):**
  - `CATEGORIES` (9 canonical names) and `LIMITS` (`TITLE_MAX: 100`, `DESCRIPTION_MAX: 300`, `AMOUNT_MAX: 10000000`) are defined once and imported by `validation.js` and `analytics.js`.
  - `EXPENSES_DATA_FILE` env variable resolves the storage file path **dynamically per call** in `getPaths()` rather than once at module load — this is what lets every test file point `process.env.EXPENSES_DATA_FILE` at its own `fs.mkdtempSync` temp directory without module-cache pollution, while normal runs default to `backend/data/expenses.json`.
  - `CORS_ORIGIN` (comma-separated origins, trimmed and filtered) overrides `DEFAULT_ALLOWED_ORIGINS` in `app.js`.
  - `PORT` (default `5000`) read in `server.js`; `app.js` exports `createApp()` and never calls `listen()` on import (clean separation between app factory and server process bootstrap — enables ephemeral-port tests).
- **Frontend (`frontend/src/constants.js`, `expenseApi.js`):**
  - `LIMITS`, `CATEGORY_NAMES`, `SORT_OPTIONS`, `CURRENCY`, `NAV_ITEMS` live in `constants.js` rather than magic numbers/strings scattered through JSX.
  - `VITE_API_URL` overrides `/api` base URL cleanly via Vite env handling.

---

### RF-10 — Meaningful naming, date/ID helpers, and high-signal comments

- **Date handling:** `frontend/src/utils/validation.js` `isRealISODate(value)` validates `YYYY-MM-DD` using a **UTC round-trip** (`new Date(Date.UTC(y, m-1, d))` then checking year/month/day getters), so impossible dates like `2026-02-30` (which JS `Date` silently rolls over to March 2) are rejected. This mirrors backend `isValidISODate` in `backend/src/validation.js` line-for-line. `getRelativeDateISO(offsetDays = 0)` in `formatters.js` replaces ad-hoc `new Date()` string slicing when computing relative form bounds like `yesterdayISO` in `ExpenseForm.jsx`.
- **ID safety & encoding:** Client API calls always `encodeURIComponent(id)` in path segments; server generates `id` via Node's built-in `crypto.randomUUID()` and never trusts client-provided `id`/`createdAt`/`updatedAt` (sanitized `value` object has a fixed 5-key shape).
- **Comments policy applied:**
  - Every module in `src/utils/`, `src/services/`, `src/controllers/`, `src/hooks/`, and `src/api/` has a short top-of-file JSDoc block stating its single responsibility.
  - Non-obvious math and concurrency invariants have inline "why" comments (e.g. `roundCurrency` explaining `1.005 * 100 = 100.49999999999999`, `db.js` header explaining single-process write-queue scope and `wx` exclusive creation, `Modal` explaining `dismissibleRef`, `useExpenses` explaining `latestRequestIdRef` and `{ record, refreshed }` semantics, `Analytics.jsx` noting share bar = `item.percentage`).
  - Removed stale/misleading comments (e.g., old comments implying amounts are rounded to 2 decimals or that `PATCH` is supported) and updated README API notes accordingly.
  - Removed unused imports: static scan of all **46** `.js`/`.jsx` files in `backend/src`, `backend/app.js`, `backend/server.js`, and `frontend/src` identified exactly **1** unused symbol (`sendError` in `expenseController.js` line 5) — removed, leaving **0** unused imports/requires.

---

### RF-11 — Test architecture organized by layer (no new test framework)

- **Backend (`"test": "node --test tests/*.test.js"`):**
  - `tests/api.test.js` (10 tests): black-box HTTP contract tests starting `createApp()` on an ephemeral port (`app.listen(0)`) with an isolated temp `EXPENSES_DATA_FILE`, testing real HTTP status codes and JSON bodies, persistence on disk, CRUD lifecycle, filters, analytics accuracy, and unknown-route 404 JSON.
  - `tests/regression.test.js` (11 tests): named regression tests directly traceable to fixed bugs (`BUG-01:` through `BUG-06:`) plus concurrency (40 parallel POSTs on a fresh store), client-supplied ID stripping, CORS/security headers, and data-file mtime preservation on 404s.
  - `tests/units.test.js` (7 tests): fast pure-function tests for `money.js` (`roundCurrency`, `sumAmounts`, `AMOUNT_PATTERN`), `validation.js`, `analytics.js`, and `expenseQueryService.js` — zero network or disk needed for most cases.
- **Frontend (`"test": "node --test tests/*.test.js"`):**
  - Pure ES modules import their dependencies with explicit `.js` extensions (`import { AMOUNT_PATTERN } from './money.js'`) so Node 24 runs them natively without a bundler or transpiler.
  - API client tests mock `globalThis.fetch` cleanly in isolation and restore it after each test — testing real `request()` logic including `AbortController` timers with short test timeouts (e.g., `timeoutMs = 40`) rather than fake timers.

---

### RF-12 — Stylesheet organization without adding CSS tooling

- Kept single pure-CSS3 architecture in `frontend/src/styles/index.css` (CSS custom properties in `:root`, consistent card/button/modal/table utility classes) — no Tailwind, CSS-in-JS runtime, or Sass dependency introduced.
- Scoped layout and state fixes cleanly alongside related rules with comments:
  - `.sidebar { overflow-y: auto; overscroll-behavior: contain; }` + `flex-shrink: 0` on `.sidebar-brand`, `.sidebar-add-btn`, `.sidebar-footer` (BUG-12).
  - `.char-counter-over` for over-limit character counters in `ExpenseForm` (`titleOver` state toggles it so users see why a 101-char title is invalid).
  - `.modal-close-btn:disabled` visual disabled state matching the `disabled` attribute during saves.
  - Mobile visibility rules pairing `.table-responsive` and `.expense-cards-mobile` (cards shown on small screens, table hidden; desktop shows table) so mobile DOM and desktop DOM stay synchronized from the same data.

---

## 5. What Was Deliberately Left Unchanged (No Unnecessary Rewrite)

Refactoring discipline means knowing what **not** to touch. The following components were already well-structured or worked correctly, so they were preserved rather than rewritten for novelty:

| Module / Area | Why it was kept as-is | What (if anything) changed |
|---|---|---|
| `backend/src/db.js` overall architecture (writeQueue + temp-file rename) | Sound atomic-write + serialized-write design | Local fixes only: `changed: false` skip on 404 (BUG-05), `wx` + `initPromises` race-safe seeding, rename retry & temp cleanup, `EXPENSES_DATA_FILE` dynamic path helper |
| `backend/src/analytics.js` public API `computeAnalyticsSummary(expenses)` | Correct aggregation structure once math helpers and `sortByNewest` were plugged in | Replaced inline rounding/summing/comparators with `roundCurrency`, integer paise sums, and shared `sortByNewest` (BUG-03, BUG-04) |
| `backend/src/validation.js` & `src/seedData.js` structure | Clean pure functions already | Replaced permissive `Number()` coercion with strict decimal pattern + calendar-date validation; seed data itself untouched |
| `frontend/src/components/charts/*` (`CategoryDonutChart.jsx`, `MonthlyBarChart.jsx`, `Sparkline.jsx`) | Lightweight dependency-free SVG charts that already match KPI totals, hover tooltips, and responsive sizing | Untouched — no chart library added. Verified by E2E chart hover/tooltip checks and 9 `.donut-slice` / 6 `.bar-group` counts |
| `frontend/src/hooks/useToast.jsx` (`ToastProvider`, `useToast`) | Clean Context-based toast state already | Variant styling/timing and ARIA roles verified (`error` → `role="alert"`, 6000 ms; `success`/`info` → `role="status"`, 4500 ms) so partial-sync info toasts and blocking error toasts are distinguishable |
| Pure CSS3 theme & design tokens | Cohesive visual design (lavender/indigo gradient accents, 18px card radius, soft shadows) | Kept 100% visually identical — verified by `layout-audit.cjs` computed-style token checks (`bodyBg rgb(244, 246, 251)`, `cardRadius 18px`, gradient add button) and 12 regenerated gallery screenshots |
| URL routes, HTTP verbs, response JSON schemas | Public API contract used by clients & Postman | Unchanged. All original routes and status codes preserved |

---

## 6. Behavior Preservation & Compatibility Contracts

Specifically protected contracts that external users, Postman collections, and existing tests rely on:

1. **Endpoints unchanged:** `GET /api/health`, `GET /api/expenses`, `GET /api/expenses/:id`, `POST /api/expenses`, `PUT /api/expenses/:id`, `DELETE /api/expenses/:id`, `GET /api/analytics/summary`.
2. **Response bodies:**
   - `GET /api/expenses` returns a bare **array** (not wrapped in `{ data: [...] }`) — verified by `Array.isArray` assertions in Postman and unit tests.
   - `POST` returns `201` bare created object; `PUT` returns `200` bare updated object; `GET /:id` returns `200` bare object.
   - `DELETE` returns `200` `{ message: 'Expense deleted successfully.', expense: deleted }`.
   - `GET /api/analytics/summary` returns the exact top-level keys: `totalExpenses`, `currentMonthExpenses`, `previousMonthExpenses`, `currentMonthTransactions`, `transactionCount`, `averageExpense`, `categorySummary`, `monthlySummary`, `topCategory`, `recentTransactions`, `generatedAt` (asserted via `.to.have.all.keys(...)` in the Postman `Get Analytics Summary` test script, which passed live).
3. **Navigation & DOM labels:**
   - Sidebar/MobileNav labels exactly `Dashboard`, `Transactions`, `Analytics` (internal view ids `'dashboard'`, `'expenses'`, `'analytics'`).
   - Dashboard keeps **3** KPI `.stat-card`s, 6 `.bar-group` bars, 9 `.donut-slice` slices, and `<table class="expense-table recent-table">` with 5 rows.
   - Analytics keeps **4** KPI `.stat-card`s (`.stats-grid.stats-grid-4`), `.breakdown-table`, and 6/12 month toggle (`aria-pressed`).
   - CSS selectors used by existing tests (`.expense-table tbody tr`, `.expense-mobile-card`, `#filter-search`, `#expense-amount`, `.modal-panel`, `.toast-success`, `.inline-error-banner`, `.confirm-summary`, etc.) all still match.
4. **Intentional behavior changes (all bug fixes, documented in `DEBUGGING_REPORT.md`):** Rejecting invalid amounts that used to corrupt data (`0.004`, `12.345`, `0x10`) with `400`, disallowing wildcard CORS origins, refusing to close a modal mid-save, showing errors on failed saves instead of losing input, and blocking stale fetch overwrites. These are the *desired* corrections and are explicitly tested.

---

## 7. Post-Refactoring Verification (Actually Executed)

All commands below were executed on the final refactored codebase:

### 7.1 Unit & Integration Tests

```bash
# Backend — from backend/
npm test
# > node --test tests/*.test.js
# tests 28 | pass 28 | fail 0   (~4.79s total)

# Frontend — from frontend/
npm test
# > node --test tests/*.test.js
# tests 28 | pass 28 | fail 0   (~1.68s total)
```

| Test file | Tests | Pass | Fail | Focus |
|---|---|---|---|---|
| `backend/tests/api.test.js` | 10 | 10 | 0 | Health, seed persistence, POST 201/400, GET 404, PUT 200/400/404, DELETE 200/404, query filters, analytics aggregates, unknown routes |
| `backend/tests/regression.test.js` | 11 | 11 | 0 | BUG-01 (2 tests), BUG-02 (2 tests), BUG-04 (1), BUG-05 (1), BUG-06 (1), description+title case-insensitive search (1), malformed bodies incl. array/null/>100KB/text/plain/bad syntax (1), mass-assignment stripping (1), 40 parallel POSTs (1) |
| `backend/tests/units.test.js` | 7 | 7 | 0 | `roundCurrency` (incl. `1.005`/`2.675`/`0.1+0.2`), `sumAmounts` paise sums, `AMOUNT_PATTERN`, `isValidISODate` calendar check, `computeAnalyticsSummary` (`averageExpense` 1.01 for `[1.00, 1.01]`), empty-list summary safety, `queryExpenses` title+description filter & tie-breaks |
| `frontend/tests/expenseFilters.test.js` | 7 | 7 | 0 | Title/description search, combined filters, newest-first default, BUG-04 tie-break parity, non-mutation & `sumExpenses` |
| `frontend/tests/analytics.test.js` | 4 | 4 | 0 | `buildMonthlySeries` (N & 12-month buckets), `computeRangeStats`, `computeMonthTrend` (incl. zero baseline) |
| `frontend/tests/validation.test.js` | 6 | 6 | 0 | Valid form baseline, strict amount formats/bounds, real ISO calendar dates, title/description/category limits |
| `frontend/tests/money-formatters.test.js` | 5 | 5 | 0 | `roundCurrency` epsilon, `toPaise`/`sumAmounts` integer paise, `formatCurrency`/`formatDate` consistency |
| `frontend/tests/expenseApi.test.js` | 6 | 6 | 0 | Query encoding, 400 `ApiError` errors map, non-JSON body, network failure, 15s-configurable timeout abort, caller signal cancellation |
| **Total** | **56** | **56** | **0** | |

### 7.2 Production Build

```bash
cd frontend
npm run build
# vite v7.3.8 building client environment for production...
# ✓ 2285 modules transformed.
# dist/index.html                   1.42 kB │ gzip:  0.73 kB
# dist/assets/index-COp4bdQ-.css   44.38 kB │ gzip:  9.32 kB
# dist/assets/index-CwJuRLep.js   294.01 kB │ gzip: 90.15 kB
# ✓ built in 16.68s
```

### 7.3 Static Import Hygiene Sweep

A Node script scanned all **46** source files (`backend/src/**/*.js`, `backend/app.js`, `backend/server.js`, `frontend/src/**/*.{js,jsx}`) for `import` bindings and destructured `require(...)` bindings not referenced anywhere else in the file:
- First pass: **1** finding (`sendError` in `backend/src/controllers/expenseController.js`).
- Removed it, re-ran scan: **`Scanned 46 source files. Unused imports/requires found: 0`**.
- Re-ran `npm test` (backend): still **28/28 pass**.

### 7.4 Live Server, Browser, E2E, Layout, and Postman Verification (Final Code)

| Check | Result |
|---|---|
| Live API verification (`live-api-suite.cjs` on `http://localhost:5000`) | All CRUD, query, analytics delta, validation, malformed, CORS/security header, concurrency checks PASS |
| Real cross-process restart persistence (`live-restart-persistence.cjs`) | PASS — record & totals survive `taskkill /F` + brand-new `node server.js` process; 404 DELETE leaves mtime untouched; canonical 32 restored |
| Post-fix Edge browser suite (`post-fix-browser.cjs`, Sections A–K) | **49/49 checks PASS**, 0 uncaught page errors |
| Full E2E suite (`run-e2e.cjs` on Edge, desktop/tablet/mobile + offline + empty DB) | **10/10 groups PASS**, 12 gallery screenshots regenerated in `screenshots/`, original DB restored |
| Layout audit (`layout-audit.cjs`) | **8/8 checks PASS** (theme tokens, card spacing, 5 responsive viewports, 360×640 modal scroll & Save reachability) |
| Postman collection (`SmartSpend.postman_collection.json` run in order against live API) | **15/15 requests PASS, 30/30 `pm.test` assertions PASS**, DB returned to canonical 32 |

### 7.5 Final Canonical Data State

After all tests and refactors, the live server and `backend/data/expenses.json` hold the **exact 32-record seed**:
- `transactionCount: 32`, `totalExpenses: 130217.5`, `currentMonthExpenses: 24079.5`, `previousMonthExpenses: 27150`
- 9 categories in `categorySummary`, top category Rent `{ total: 86000, count: 6, percentage: 66.04 }`
- `/api/health` → `200`, frontend dev server on port `5173` → `200`.

---

## 8. Updated README & Developer Documentation

`README.md` has been updated alongside this refactoring to reflect the **actual** codebase rather than stale pre-refactor descriptions:

- New before/after-accurate project structure trees including `controllers/`, `services/`, `utils/`, `ExpenseActions.jsx`, `ErrorBoundary.jsx`, and the 8 automated test files.
- Updated `amount` validation documentation (strict plain decimals with ≤2 decimal places, `0.01`–`10,000,000`, numeric strings like `"250.50"` accepted and stored as numbers; no more "silently rounded to 2 decimals" claim).
- Updated `search` query parameter documentation: matches **title OR description**, case-insensitively.
- Added `CORS_ORIGIN` configuration, security headers list, single-backend-instance-per-data-file guidance, and `VITE_API_URL` notes.
- Updated automated testing instructions (`npm test` in **both** `backend/` and `frontend/`, 28 tests each = 56 total) and verification summary.
- Documented all **15** Postman requests and linked `DEBUGGING_REPORT.md`, `REFACTORING_REPORT.md`, and `PAIR_PROGRAMMING_REPORT.md` from the top-level documentation.
- Preserved all 12 `screenshots/*.png` gallery links (screenshots refreshed from the final refactored build).
