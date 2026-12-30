# SmartSpend — Debugging & Phase 1 Verification Report

**Project:** SmartSpend – Personal Expense Tracker (React 19 + Vite frontend, Node.js + Express 5 backend, JSON file persistence)
**Verification date:** 29 December 2026
**Test environment:** Windows (win32), Node.js v24.20.0, npm 11, Vite 7.3.8, Microsoft Edge (`msedge.exe`, headless via `playwright-core`)
**Currency & formatting:** Indian Rupees (`INR`, `₹`, `en-IN` locale)

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Systematic Review Methodology & Coverage](#2-systematic-review-methodology--coverage)
3. [Reproduced Issues Summary Table](#3-reproduced-issues-summary-table)
4. [Detailed Reproduced Issues & Resolutions (BUG-01 to BUG-13)](#4-detailed-reproduced-issues--resolutions)
5. [Phase 1 — Feature & API Verification (Executed Live)](#5-phase-1--feature--api-verification-executed-live)
6. [Potential Risks Reviewed but NOT Reproduced](#6-potential-risks-reviewed-but-not-reproduced)
7. [Verified-Safe Checks (Reviewed & Tested — NOT Bugs)](#7-verified-safe-checks-reviewed--tested--not-bugs)
8. [Consolidated Post-Fix Verification Results](#8-consolidated-post-fix-verification-results)

---

## 1. Executive Summary

We performed a systematic review and adversarial verification of the entire SmartSpend stack — frontend JavaScript utilities, React components/hooks, API integration layer, backend routes/controllers/runtime, input validation, money and analytics calculations, JSON file persistence, responsive CSS layout, and security/error handling.

**Key principles followed:**
- **Reproduced vs. non-reproduced separation:** Only defects that were *actually triggered and observed failing* on the pre-fix code are listed as reproduced issues (Section 4). Theoretical risks that did not reproduce as user-visible failures are listed separately in Section 6 (with hardening that was applied anyway). Security/robustness probes that passed are documented separately in Section 7 and are explicitly **not** counted as bugs.
- **Evidence-backed before/after:** Every reproduced issue below includes its exact pre-fix observed result (from dedicated reproduction scripts and live API probes) and its post-fix verification result (automated unit/regression tests, live HTTP runs, and Playwright-driven Microsoft Edge checks).
- **Data safety during verification:** Automated unit/regression tests run against isolated `EXPENSES_DATA_FILE` temp files; deterministic UI fault-injection tests intercept `/api/...` routes in the browser so real data is never touched; live API/browser tests clean up every temporary probe record they create.

### Final tally of reproduced issues: **13 found, 13 fixed, 13 re-verified**

| Dimension | Breakdown | Count |
|---|---|---|
| **Error category** | `logical` | 10 (BUG-01, BUG-02, BUG-03, BUG-04, BUG-05, BUG-08, BUG-09, BUG-10, BUG-11, BUG-12) |
| | `runtime` | 2 (BUG-07, BUG-13) |
| | `security` | 1 (BUG-06) |
| | `syntax` | **0** (none reproduced — source parsed and built cleanly) |
| **Severity** | `Critical` | **0** (none reproduced — no unrecoverable data loss or full unauthenticated remote compromise) |
| | `High` | 3 (BUG-01, BUG-07, BUG-08) |
| | `Medium` | 8 (BUG-02, BUG-03, BUG-04, BUG-06, BUG-09, BUG-10, BUG-12, BUG-13) |
| | `Low` | 2 (BUG-05, BUG-11) |

> **Honesty note on categories and severities:** Per instructions, categories are drawn strictly from `syntax`, `logical`, `runtime`, `security` and severities from `Critical`, `High`, `Medium`, `Low`. No `syntax` errors and no `Critical`-severity defects were reproduced on this codebase, so those buckets intentionally contain zero issues rather than being padded with misclassified findings.

---

## 2. Systematic Review Methodology & Coverage

### Review areas (all 9 required domains)

| Review area | What was inspected and exercised | Reproduced issues found |
|---|---|---|
| **1. Frontend JavaScript (non-React logic)** | Currency math, formatting, amount/date validation, search/filter/sort comparators, monthly series builders | BUG-04 (client sort ties), BUG-10 (client validation), BUG-11 (bar width formula) |
| **2. React components & state** | `App.jsx`, `useExpenses.js`, `Modal`, `ConfirmDialog`, `ExpenseForm`, `ExpenseTable`, `ExpensesView`, `Dashboard`, `Analytics`, `main.jsx` | BUG-07 (modal dismissal / missing error feedback), BUG-08 (stale response race), BUG-09 (swallowed post-mutation refresh error), BUG-13 (null payload crash, no error boundary) |
| **3. API integration (client ↔ Express)** | `expenseApi.js` fetch wrapper, HTTP status handling, non-JSON bodies, network failures, aborts/timeouts, error propagation, CORS from browser origins | BUG-07 (mutation failure not surfaced in open form), BUG-09 (partial-refresh failure misreported as full success); timeout hardening documented in Section 6 (R-01) |
| **4. Backend runtime & Express wiring** | `app.js` middleware order, `server.js` startup/shutdown, route registration, 404/405 paths, body-parser limits, global error handler, floating promises | Reviewed & hardened (no unhandled rejections; floating `ensureDataFile()` removed); verified-safe checks in Section 7 |
| **5. Input validation (client & server)** | `title`, `amount` (numbers, strings, hex, scientific, sub-paise, decimals, booleans, arrays, objects, caps), `category`, `date` (`YYYY-MM-DD` real calendar), `description`, body types | BUG-01 (sub-paise rounds to 0), BUG-02 (hex / >2 decimals accepted), BUG-10 (client amount rules weaker than server) |
| **6. Calculations & analytics** | Total sum, category totals/counts/percentages, top category, current/previous month totals, `averageExpense` rounding, 6-month buckets, recent transactions, share bar widths | BUG-03 (IEEE-754 rounding error on average), BUG-04 (ordering mismatch vs `recentTransactions`), BUG-11 (bar width vs % label mismatch) |
| **7. Persistence & concurrency** | JSON read/write, atomic temp-file rename, write queue serialization, seed-on-first-run, mtime side effects of failed mutations, real OS process kill & restart, parallel POSTs | BUG-05 (404 DELETE rewrites `expenses.json`); multi-process / cold-start / AV-lock risks in Section 6 (R-02, R-03, R-04); cross-process restart verified in Section 5.4 |
| **8. Responsive UI & accessibility** | Desktop (`1440`, `1280`), tablet (`820`, `768`), mobile (`390`, `360`), short desktop heights (`500`, `450`, `400`), landscape phone (`844×390`), small phone (`320×568`, `360×640`) | BUG-12 (sidebar footer unreachable at short viewport heights); modal reachability & mobile overflow verified safe in Section 7 |
| **9. Security & error handling** | CORS allowlist & preflight headers, security headers, XSS injection via title/description, mass assignment, path traversal, prototype pollution, payload size limits, corrupted DB file, stack-trace leaks, error envelopes | BUG-06 (permissive wildcard CORS, missing security headers); all other security probes verified safe in Section 7 |

### Verification tooling used

| Layer | Tooling / suite | Scope |
|---|---|---|
| Pre-fix reproduction (backend) | `review/repro-backend.cjs` (isolated temp `EXPENSES_DATA_FILE` via `createApp()` on ephemeral port) | Amount validation, rounding, sort order, file mtime on 404, CORS preflight, malformed payloads, mass assignment |
| Pre-fix reproduction (frontend, Edge) | `review/repro-frontend.cjs`, `repro-round2.cjs`, `repro-round3.cjs`, `repro-security-shape.cjs`, `repro-layout-edge.cjs` (Playwright route interception on `pathname.startsWith('/api/')`) | Modal dismissal during save, stale fetch race, refresh failure swallowing, decimal validation, share bars, sidebar clipping, `null` payload crash, landscape modal reachability |
| Backend automated tests | `cd backend && npm test` (`node --test tests/*.test.js`) | 28 tests across `api.test.js` (10), `regression.test.js` (11), `units.test.js` (7) |
| Frontend automated tests | `cd frontend && npm test` (`node --test tests/*.test.js`) | 28 tests across `expenseFilters.test.js` (7), `analytics.test.js` (4), `validation.test.js` (6), `money-formatters.test.js` (5), `expenseApi.test.js` (6) |
| Live API & restart tests (real Express server on port 5000) | `review/live-api-suite.cjs`, `live-queries-verify.cjs`, `live-restart-persistence.cjs` (real child-process kill & spawn) | Full CRUD + analytics deltas, 14+ validation/malformed probes, CORS/security headers, 30 parallel POSTs, real cross-process restart persistence |
| Post-fix browser verification (Edge) | `review/post-fix-browser.cjs` → `post-fix-browser-evidence.json` | 49 automated checks across 11 sections (A–K), 0 uncaught page errors expected |
| Full E2E & layout audit (Edge) | `e2e/run-e2e.cjs`, `e2e/layout-audit.cjs` | 10 E2E groups + 8 layout-audit checks + 12 gallery screenshots |

---

## 3. Reproduced Issues Summary Table

| Issue ID | File(s) where root cause lived | Summary of reproduced defect | Category | Severity | Before (observed) → After (verified) | Status |
|---|---|---|---|---|---|---|
| **BUG-01** | `backend/src/validation.js` | Sub-paise positive amounts rounded to ₹0 and stored | `logical` | `High` | `amount: 0.004` → `201` (`amount: 0`) → **`400`** field error | Fixed & verified |
| **BUG-02** | `backend/src/validation.js` | Hex strings and >2-decimal amounts silently coerced/rounded | `logical` | `Medium` | `"0x10"` → `201` (`16`); `12.345` → `201` (`12.35`) → **both `400`** | Fixed & verified |
| **BUG-03** | `backend/src/analytics.js` | `averageExpense` rounded `1.005` down to `1` due to float representation | `logical` | `Medium` | Avg of `1.00` & `1.01` = `1` → **`1.01`** | Fixed & verified |
| **BUG-04** | `backend/src/routes/expenseRoutes.js` (now `src/services/expenseQueryService.js`), `frontend/src/components/expenses/ExpensesView.jsx` | Default list order and sort tie-breaks inconsistent with `recentTransactions` and across sort directions | `logical` | `Medium` | List `["SameDay First","SameDay Second"]` vs recent `["SameDay Second","SameDay First"]`; ties reversed on `desc` → **identical & direction-independent ties** | Fixed & verified |
| **BUG-05** | `backend/src/db.js` | 404 DELETE / PUT on non-existent ID rewrote `expenses.json` on disk | `logical` | `Low` | `httpStatus: 404` with `fileMtimeChanged: true` → **`fileMtimeChanged: false`** (`mtimeUnchangedOn404: true`) | Fixed & verified |
| **BUG-06** | `backend/app.js` | Wildcard CORS (`*`), `PATCH` allowed, no security headers | `security` | `Medium` | Preflight from `https://malicious-example.com` → `204` with `ACAO: *`, `GET,HEAD,PUT,PATCH,POST,DELETE` → **no `ACAO` header**; security headers set on all responses | Fixed & verified |
| **BUG-07** | `frontend/src/components/ui/Modal.jsx`, `frontend/src/App.jsx`, `frontend/src/components/expenses/ExpenseForm.jsx` | Add/Edit modal dismissible mid-save; failed save gave no visible error in form; ConfirmDialog had enabled-looking no-op X | `runtime` | `High` | `modalClosedOnEscape/XButton/Backdrop: true`; delayed 500 → `errorFeedbackShownAfterFailure: false` → **all dismissal blocked while saving, 500 shows `.toast-error` + `.form-alert-error`** | Fixed & verified |
| **BUG-08** | `frontend/src/hooks/useExpenses.js` | Overlapping fetches had no race guard — slow stale response overwrote newer state after mutation | `logical` | `High` | Table reverted `2 → 1` rows, Beta disappeared, Dashboard Total KPI `₹100` while server had `₹350` → **stays `2` rows, KPI `₹350`** | Fixed & verified |
| **BUG-09** | `frontend/src/hooks/useExpenses.js`, `frontend/src/App.jsx` | Post-mutation refresh failure swallowed → `"New expense added successfully!"` toast with stale UI | `logical` | `Medium` | `postSucceeded: true`, success toast shown, UI `1` row vs backend `2` rows → **info toast + inline Retry banner, 0 false success toasts** | Fixed & verified |
| **BUG-10** | `frontend/src/utils/validation.js` (and `ExpenseForm.jsx` `min="0"`) | Client accepted `0.004` and `12.345` and sent POST requests | `logical` | `Medium` | `amount004ErrorsShown: []`, modal closed, `totalPostsSent` incremented, `min="0"` → **`min="0.01"`, inline errors, `0` POSTs for 6 invalid values** | Fixed & verified |
| **BUG-11** | `frontend/src/components/analytics/Analytics.jsx` | Category share bar width scaled to `maxCategoryTotal` (Rent always 100%) instead of share percentage | `logical` | `Low` | Rent bar `100%` wide vs label `65.99%` (on 33-record fixture) → **Rent bar `66.04%` matches `66.04%` label** (+ `role="progressbar"`) | Fixed & verified |
| **BUG-12** | `frontend/src/styles/index.css` | Fixed sidebar had `overflow-y: visible`, clipping footer below short desktop viewport heights | `logical` | `Medium` | At `1280×500`: `overflowY: visible`, `footerBottom: 510`, unreachable → **`overflowY: auto`, footer bottom `480` after sidebar scroll** | Fixed & verified |
| **BUG-13** | `frontend/src/hooks/useExpenses.js`, missing `ErrorBoundary` in `frontend/src/main.jsx` | HTTP 200 with JSON `null` body crashed render to a blank white screen | `runtime` | `Medium` | `blankScreen: true`, `pageErrors: ["Cannot read properties of null (reading 'length')"]` → **`.server-error-card` + Retry Connection recovery, 0 uncaught page errors** | Fixed & verified |

---

## 4. Detailed Reproduced Issues & Resolutions

### BUG-01 — Sub-paise amounts silently rounded to ₹0 and persisted

- **Issue ID:** BUG-01
- **File Name:** `backend/src/validation.js`
- **Description:** The server accepted tiny positive decimal amounts such as `0.004` (`> 0` check passed before rounding) and then rounded them with `Math.round(n * 100) / 100`. The client received `201 Created` with `"amount": 0`, creating a zero-rupee expense that violated the business rule `amount > 0` and distorted transaction counts and category percentages without adding a single paise to totals.
- **Error Category:** `logical`
- **Severity:** `High`
- **Root Cause:** Validation checked positivity on the *raw* input (`Number(body.amount) > 0`) and performed rounding *after* validation without re-checking the rounded value, and without requiring an integer-paise (≤2 decimal places) representation in the first place.
- **Suggested Correction:** Validate the trimmed input string against a plain-decimal pattern (`AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/`) that permits at most two decimal places, combined with explicit `parsed <= 0` and `parsed > LIMITS.AMOUNT_MAX` checks. Check in order: missing/blank → `'Amount is required.'`; boolean/array/object → `'Amount must be a valid positive number.'`; non-finite → `'Amount must be a valid number.'`; `<= 0` → `'Amount must be greater than zero.'`; pattern mismatch → `'Amount must be a plain decimal number with at most 2 decimal places (min 0.01, e.g., 250 or 250.50).'`; over cap → `'Amount cannot exceed 1,00,00,000.'`. Only assign `amount = parsed` when every check passes. *(Implemented in `backend/src/validation.js` using shared `AMOUNT_PATTERN` from `backend/src/utils/money.js`.)*
- **Verification Method:**
  - **Pre-fix repro** (`node review/repro-backend.cjs`, isolated temp DB): `POST /api/expenses` with `{ title: 'Tiny Amount', amount: 0.004, category: 'Food', date: '2026-12-29' }` produced `tinyAmountRoundsToZero = { status: 201, storedAmount: 0 }`.
  - **Post-fix live API** (`review/live-api-suite.cjs` → `live-api-evidence.json` and `postman-collection-evidence.json`):
    - `POST /api/expenses` with `amount: 0.004` → `HTTP/1.1 400 Bad Request`:
      ```json
      {
        "message": "Validation failed. Please fix the highlighted fields.",
        "errors": {
          "amount": "Amount must be a plain decimal number with at most 2 decimal places (min 0.01, e.g., 250 or 250.50)."
        }
      }
      ```
  - **Automated tests:** `backend/tests/regression.test.js` — `BUG-01: rejects sub-paise amounts (0.004, 0.009, 0) that previously rounded to ₹0` (PASS) and `BUG-01: accepts minimum valid currency amount ₹0.01 and stores exact paise` (PASS).

---

### BUG-02 — Hex strings and >2-decimal amounts silently coerced/rounded

- **Issue ID:** BUG-02
- **File Name:** `backend/src/validation.js`
- **Description:** Non-decimal numeric strings and amounts with 3+ decimal places were accepted and silently transformed: `"0x10"` was coerced by `Number()` to hexadecimal `16`, `"1e3"` was coerced to `1000` via scientific notation, and `12.345` was rounded to `12.35` without informing the caller. Silent coercion breaks user trust and API predictability.
- **Error Category:** `logical`
- **Severity:** `Medium`
- **Root Cause:** Relying on JavaScript's permissive `Number(value)` conversion (which accepts hex literals, exponent notation, whitespace-padded tokens, etc.) plus unconditional `Math.round(n * 100) / 100` instead of validating the lexical decimal format first.
- **Suggested Correction:** Enforce lexical format with `AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/` on the trimmed raw string before converting, returning the shared 400 validation envelope for any non-plain-decimal input while still allowing legitimate numeric strings like `"250.50"` (stored as numeric `250.5`). *(Implemented in `backend/src/validation.js` and `backend/src/utils/money.js`.)*
- **Verification Method:**
  - **Pre-fix repro** (`repro-backend.cjs`): `hexStringAccepted = { status: 201, storedAmount: 16 }` for `'0x10'`; `threeDecimalsSilentlyRounded = { status: 201, storedAmount: 12.35 }` for `12.345`.
  - **Post-fix live API** (`live-api-evidence.json`):
    - `"amount": "0x10"` → `400` (`errors.amount`: `"...plain decimal number with at most 2 decimal places (min 0.01, e.g., 250 or 250.50)."`)
    - `"amount": 12.345` → `400` (same message)
    - `"amount": "1e3"` → `400` (same message)
    - `"amount": true` (boolean) → `400` with `errors.amount: "Amount must be a valid positive number."`
    - `"amount": "250.50"` → `201` with `"amount": 250.5` (numeric) — legitimate string input still works.
  - **Automated tests:** `regression.test.js` `BUG-02: rejects >2 decimal places, hex strings, scientific notation, booleans & arrays` (PASS), `BUG-02: accepts numeric strings with up to 2 decimals (e.g. "250.50") and stores numeric value` (PASS), `units.test.js` `money.AMOUNT_PATTERN matches only plain non-negative decimals with 0-2 decimal places` (PASS).

---

### BUG-03 — `averageExpense` rounding error (`1.00` + `1.01` averaged to `1`)

- **Issue ID:** BUG-03
- **File Name:** `backend/src/analytics.js` (helper extracted to `backend/src/utils/money.js`)
- **Description:** For two expenses of ₹1.00 and ₹1.01, the exact arithmetic mean is `1.005`, which rounds to `1.01` at two decimal places. `GET /api/analytics/summary` instead reported `averageExpense: 1` (off by ₹0.01), so averages and KPI cards displayed inaccurate currency values at half-paise boundaries.
- **Error Category:** `logical`
- **Severity:** `Medium`
- **Root Cause:** Naive floating-point rounding `Math.round((total / count) * 100) / 100`. In IEEE-754 binary64, `2.01 / 2` is `1.005`, and `1.005 * 100` evaluates to `100.49999999999999` (one ULP below `100.5`), so `Math.round(...)` returns `100` (`1.00`) instead of `101` (`1.01`).
- **Suggested Correction:** Centralize money math in `roundCurrency(value)` with epsilon compensation: compute `scaled = num * 100`, add `Math.sign(scaled) * Number.EPSILON * Math.abs(scaled) * 2` before `Math.round`, and divide by `100`. Also sum all currency totals and category buckets in **integer paise** (`sumAmounts` / `totalPaise`) to eliminate accumulated float drift (e.g., `0.1 + 0.2`). Use the same `roundCurrency` and `sumAmounts` helpers on the frontend (`frontend/src/utils/money.js`). *(Implemented in both `money.js` modules and `backend/src/analytics.js`.)*
- **Verification Method:**
  - **Pre-fix repro** (`repro-backend.cjs`): calling `computeAnalyticsSummary([{amount: 1.00}, {amount: 1.01}])` produced `averageRoundingPrecision = { expected: 1.01, actual: 1 }`.
  - **Post-fix unit tests** (`backend/tests/units.test.js`): `money.roundCurrency compensates IEEE-754 epsilon correctly` asserts `roundCurrency(1.005) === 1.01` and `roundCurrency(2.675) === 2.68` (both PASS); `money.sumAmounts sums in integer paise without float drift` asserts `sumAmounts([0.1, 0.2]) === 0.3` (PASS); `analytics.computeAnalyticsSummary returns accurate averages, sums & percentages` verifies `averageExpense: 1.01` for the `[1.00, 1.01]` case (PASS).
  - **Frontend parity tests** (`frontend/tests/money-formatters.test.js`): `roundCurrency compensates IEEE-754 epsilon` and `sumAmounts and toPaise work in integer paise` (both PASS).

---

### BUG-04 — Default list order and sort tie-breaks inconsistent across views and sort directions

- **Issue ID:** BUG-04
- **File Name:** `backend/src/routes/expenseRoutes.js` (logic moved to `backend/src/services/expenseQueryService.js`) and `frontend/src/components/expenses/ExpensesView.jsx` (logic moved to `frontend/src/utils/expenseFilters.js`)
- **Description:**
  1. Two expenses added on the same date appeared in one order in `GET /api/expenses` (`date` sort only) and in the opposite order in `GET /api/analytics/summary` → `recentTransactions` (`date` + `createdAt` sort). The Dashboard's Recent Transactions table therefore disagreed with the top rows of Transactions ("Newest first").
  2. When sorting by amount (client and server), ties were computed as `comparison * direction`. Equal amounts in `amount=desc` were ordered by *oldest* creation first, whereas `amount=asc` showed *newest* first — reversing tie order when toggling direction and mismatching between client and server.
- **Error Category:** `logical`
- **Severity:** `Medium`
- **Root Cause:** Two different ad-hoc comparators: route filter used `a.date.localeCompare(b.date) * dir` with no `createdAt` tie-break, while `recentTransactions` sorted by `date` desc then `createdAt` desc. Client `ExpensesView` implemented its own inline comparator that also multiplied tie-breaker comparisons by `direction`.
- **Suggested Correction:** Define a single canonical `compareNewestFirst(a, b)` (`date` descending, then `createdAt` descending) and reuse it everywhere: default list fast-path (`sortBy=date&order=desc`), `sortByNewest()` for `recentTransactions`, and as a **direction-independent** final tie-break (`return compareNewestFirst(a, b)` outside `comparison * direction`) for non-default sorts. Mirror the exact logic in `frontend/src/utils/expenseFilters.js`. *(Implemented in `expenseQueryService.js`, `analytics.js` (`sortByNewest`), and `expenseFilters.js`.)*
- **Verification Method:**
  - **Pre-fix repro** (`repro-backend.cjs`): after creating `SameDay First` then `SameDay Second` on the same date, `sameDateOrderMismatch = { listOrder: ["SameDay First", "SameDay Second"], recentTransactionsOrder: ["SameDay Second", "SameDay First"] }`.
  - **Post-fix live parity** (`live-queries-evidence.json` and `post-fix-browser-evidence.json`):
    - Client/server parity for filter `search=rent, sort=amount-asc`: 6 identical IDs in identical order (`identicalOrder: true`).
    - Browser Transactions view sort orders `amount-asc`, `amount-desc`, `date-asc` all matched `GET /api/expenses?...` row-for-row (33/33 rows identical at check time).
  - **Automated tests:** `regression.test.js` `BUG-04: default list order matches recentTransactions and amount sort tie-breaks are stable` (PASS); `units.test.js` `expenseQueryService.queryExpenses filters title+description and keeps deterministic tie-breaks` (PASS); `expenseFilters.test.js` `default sort (date-desc) matches newest-first with createdAt tie-break` and `BUG-04 client parity: equal amounts tie-break newest-first regardless of asc/desc` (both PASS).

---

### BUG-05 — 404 DELETE / PUT rewrote `expenses.json` on disk despite failing

- **Issue ID:** BUG-05
- **File Name:** `backend/src/db.js`
- **Description:** Calling `DELETE /api/expenses/non-existent-id-404` correctly returned HTTP `404`, but the store's update/delete helper still wrote the unchanged array back to `expenses.json` through a temp file and rename. Every failed delete (e.g. user double-clicking delete, retrying a stale request, or probing random IDs) unnecessarily mutated the database file's mtime, updated file metadata, and triggered file watchers — and `PUT` on a missing ID followed the same read-modify-write path.
- **Error Category:** `logical`
- **Severity:** `Low`
- **Root Cause:** `deleteExpense`/`updateExpense` inside the write-queue mutator computed `next = expenses.filter(...)` and unconditionally executed `await writeAll(...)` on the resulting array without tracking whether any record actually changed.
- **Suggested Correction:** Have queue mutators return `{ next, result, changed }`. For missing IDs in `updateExpense` and `deleteExpense`, return `{ next: expenses, result: null, changed: false }`; in `enqueueMutation`, only call `writeAllInternal(next)` when `changed !== false`, and return `null` so the controller responds `404`. *(Implemented in `backend/src/db.js` lines 132–145, 162–188.)*
- **Verification Method:**
  - **Pre-fix repro** (`repro-backend.cjs`): `noOpDeleteRewritesFile = { httpStatus: 404, fileMtimeChanged: true }`.
  - **Post-fix real cross-process restart test** (`restart-persistence-evidence.json`): `DELETE` marker → `firstStatus: 200`; immediate repeat `DELETE` → `secondStatus: 404`, body `{ "message": "Expense not found with the given ID." }`, and `mtimeUnchangedOn404: true`.
  - **Automated test:** `regression.test.js` `BUG-05: 404 DELETE and 404 PUT do not modify or rewrite the data file on disk` (asserts both mtime and raw file bytes are unchanged — PASS).

---

### BUG-06 — Permissive wildcard CORS, unsafe `PATCH` preflight allowance, and missing security headers

- **Issue ID:** BUG-06
- **File Name:** `backend/app.js`
- **Description:** The API was mounted with default `cors()` settings. A cross-origin preflight (`OPTIONS /api/expenses`) from an untrusted website (`Origin: https://malicious-example.com`) was approved with `Access-Control-Allow-Origin: *` and `Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE`, allowing any website visited by a user to read and mutate their expense data from browser JavaScript (a cross-origin data-theft / CSRF-like risk on localhost APIs). In addition, responses lacked basic browser hardening headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), and `PATCH` was advertised even though `PATCH` routes do not exist.
- **Error Category:** `security`
- **Severity:** `Medium`
- **Root Cause:** Default `cors()` middleware configuration (`origin: '*'`, default `methods` list) used without an origin allowlist, and no middleware setting defensive HTTP headers on API responses.
- **Suggested Correction:**
  - Configure `cors` with an `origin(origin, callback)` function backed by an allowlist (`CORS_ORIGIN` comma-separated env override, defaulting to `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:4173`, `http://127.0.0.1:4173`). Allow requests with **no** `Origin` header (Postman, curl, server-to-server). For disallowed origins call `callback(null, false)` so no `Access-Control-Allow-Origin` header is emitted (browser blocks reading the response).
  - Restrict `methods` to `['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']` and `allowedHeaders` to `['Content-Type']`.
  - Add middleware setting `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` on every response (including preflights and error responses).
  *(Implemented in `backend/app.js`.)*
- **Verification Method:**
  - **Pre-fix repro** (`repro-backend.cjs`): `corsPreflight = { status: 204, allowOrigin: "*", allowMethods: "GET,HEAD,PUT,PATCH,POST,DELETE" }` for `Origin: https://malicious-example.com`, and security headers were absent.
  - **Post-fix live checks** (`live-api-evidence.json` and a fresh `fetch` preflight against the running server on port 5000):
    - Allowed origin `http://localhost:5173` preflight: `204` with `access-control-allow-origin: http://localhost:5173`, `access-control-allow-methods: GET,POST,PUT,DELETE,OPTIONS`, plus `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy: no-referrer`.
    - Disallowed origin `https://malicious-example.com` preflight (`Access-Control-Request-Method: DELETE`, `Access-Control-Request-Headers: Content-Type`): **no `Access-Control-Allow-Origin` header (`null`) and no `Access-Control-Allow-Methods` header (`null`)** — browsers refuse this preflight. (Express's default OPTIONS handler responds to the bare request without CORS approval; `GET` from disallowed origins also returns **no** `Access-Control-Allow-Origin` header.)
    - Request without `Origin` (Postman/curl style): `200` OK (`{"status":"ok","service":"SmartSpend API"}`) with all three security headers present.
  - **Automated test:** `regression.test.js` `BUG-06: CORS restricts origins via allowlist and sets security headers` (PASS).

---

### BUG-07 — Add/Edit modal closable mid-save; failed save errors invisible; ConfirmDialog dead close icon

- **Issue ID:** BUG-07
- **File Name:** `frontend/src/components/ui/Modal.jsx`, `frontend/src/App.jsx`, `frontend/src/components/expenses/ExpenseForm.jsx` (and `ConfirmDialog.jsx` on `Modal`)
- **Description:** Three related in-flight UX defects in modal handling:
  1. While a `POST`/`PUT` save was still in flight, pressing **Escape**, clicking the **X** close button, or clicking the **backdrop** closed the modal immediately.
  2. If the in-flight save then failed (e.g. server 500 after a slow disk write), `App.jsx` closed/did not re-open the form context and only surfaced failure weakly — with a delayed failing POST, `errorFeedbackShownAfterFailure` was `false`, so the user lost their typed form inputs and never saw why nothing was saved.
  3. `ConfirmDialog` passed a no-op handler for the X close button on `Modal`, leaving an enabled-looking close icon that did nothing when clicked, and allowed Escape to dismiss while `DELETE` was in flight.
- **Error Category:** `runtime`
- **Severity:** `High`
- **Root Cause:**
  - `Modal` attached an unconditional `keydown` (Escape) and backdrop `onClick` listener calling `onClose` without checking a `dismissible` prop; the X button was never disabled during submission.
  - `App.jsx` did not track an `isSaving` state (`isSaving` did not exist before the fix), did not rethrow mutation errors from `handleSaveExpense` to `ExpenseForm`, and closed/lost modal context around the failing request.
  - `ConfirmDialog` rendered a close affordance without wiring it to cancel (or disabling it when `isDeleting`).
- **Suggested Correction:**
  - Add `dismissible = true` prop to `Modal`; keep it in a `dismissibleRef` updated on each render (so the `useEffect` listening for Escape can depend only on `[isOpen]` without re-subscribing), guard Escape and backdrop clicks with `dismissible`, and disable `.modal-close-btn` (`disabled={!dismissible}`) when `!dismissible`. Use React `useId()` for `aria-labelledby` linking while keeping `.modal-title`.
  - Track `isSaving` in `App.jsx`; pass `submitting={isSaving}` to `ExpenseForm` and `dismissible={!isSaving}` to `Modal`. Disable Cancel and Submit buttons while `submitting`, ignore duplicate submits in `ExpenseForm.handleSubmit`, and guard `closeFormModal` with `if (!isSaving)`. On mutation error, show a `showToast(msg, 'error')` **and rethrow** so `ExpenseForm` catches it inside its still-open modal and renders `.form-alert-error` (plus field-level `errors` if the server returned 400 `errors`). Keep the modal open on mutation failure.
  - Pass `dismissible={!isDeleting}` in `ConfirmDialog` and wire Cancel/X to `onCancel` (guarded by `!isDeleting`).
  *(Implemented in `Modal.jsx`, `ConfirmDialog.jsx`, `ExpenseForm.jsx`, `App.jsx`.)*
- **Verification Method:**
  - **Pre-fix repro** (`repro-frontend.cjs` with gated POST held open on the mock server → `findings.modalDismissibleWhileSubmitting`):
    ```json
    {
      "modalClosedOnEscape": true,
      "modalClosedOnXButton": true,
      "modalClosedOnBackdrop": true,
      "errorFeedbackShownAfterFailure": false
    }
    ```
  - **Post-fix browser verification** (`post-fix-browser.cjs` Section A → `post-fix-browser-evidence.json` `BUG07_modalAndErrorFeedback`, all 6 assertions PASS):
    - During gated `POST`: `openAfterEscape: true`, `xDisabled: true`, `openAfterX: true`, `openAfterBackdrop: true`, `cancelDisabled: true` (modal stayed open under all 4 dismissal attempts).
    - After releasing gated `500` `{ message: 'Simulated disk failure on save' }`: `openAfterFailure: true` (modal still open with form values preserved), `.toast-error` text `"Simulated disk failure on save"`, `.modal-panel .form-alert-error` text `"Simulated disk failure on save"`, `errorToastRole: "alert"`.
    - After request settled: pressing Escape closed the modal (`closedAfterSettled: true`).
    - ConfirmDialog during gated `DELETE`: `dialogOpenOnEscapeWhileDeleting: true`, `dialogXDisabledWhileDeleting: true`; after gated `500` delete failure, `dialogStaysOpenOnDeleteFailure: true` and Cancel closed it cleanly.
    - `pageErrors: []` (zero uncaught errors).
  - **E2E regression:** `run-e2e.cjs` mobile test confirms Escape still closes a non-submitting modal.

---

### BUG-08 — Stale overlapping API responses overwrite newer state (fetch race condition)

- **Issue ID:** BUG-08
- **File Name:** `frontend/src/hooks/useExpenses.js`
- **Description:** `fetchAll()` had no sequencing guard. When an older, slower `GET /api/expenses` + `GET /api/analytics/summary` refresh (started via Retry) overlapped with a newer post-mutation refresh, the stale response — which did not include the just-added expense — resolved *last* and overwrote the newer state.
- **Error Category:** `logical`
- **Severity:** `High`
- **Root Cause:** `fetchAll` unconditionally called `setExpenses` and `setSummary` whenever its `Promise.all` resolved, with no monotonic request ID, `AbortController`, or unmount invalidation. `finally` also unconditionally toggled loading flags even if a newer request was active.
- **Suggested Correction:** Add `latestRequestIdRef = useRef(0)`. Increment it at the start of every `fetchAll` (`const requestId = ++latestRequestIdRef.current`) and capture it. Before committing `setExpenses`, `setSummary`, `setError`, or toggling `loading`/`refreshing` in `finally`, verify `requestId === latestRequestIdRef.current`; otherwise return `false` without touching state. Increment the ref in the mount effect's cleanup to invalidate in-flight requests on unmount (also protecting against StrictMode remount races). *(Implemented in `frontend/src/hooks/useExpenses.js` lines 29–79.)*
- **Verification Method:**
  - **Pre-fix repro** (`repro-round3.cjs` deterministic deferred-gate harness → `out.staleRaceDeterministic`, `pageErrors: []`): initial 1 record (`₹100`) → Retry `R1` held behind a gate with snapshot of 1 record → user adds `Expense Beta` (`₹250`, `R2` fast refresh completes) → stale `R1` released. Observed: `rowsAfterR2Committed: 2`, `rowsAfterStaleR1Released: 1` (table reverted from 2 rows back to 1), `betaVisibleAfterR1: false`, `totalKpiAfterR1: "₹100"` while `actualServerTotal: 350`. (Earlier ungated repro `repro-frontend.cjs` → `findings.staleFetchOverwritesNewerState` likewise recorded rows dropping after slow `R1` resolved via `rowsAfterPostRefreshR2` vs `rowsAfterSlowOlderR1Resolves`.)
  - **Post-fix browser verification** (`post-fix-browser.cjs` Section B, same deterministic gate design — all 4 checks PASS):
    - `rowsBeforeRelease: 2` (R2 committed 2 rows)
    - After releasing stale R1: `rowsAfterRelease: 2`, `betaVisibleAfterRelease: true`, `bannerAfterRelease: 0`
    - Dashboard Total KPI after R1 release: `totalKpiAfterR1: "₹350"` (equals `actualServerTotal: 350`)
    - `pageErrors: []`.

---

### BUG-09 — Post-mutation refresh failure swallowed → false success toast with stale UI

- **Issue ID:** BUG-09
- **File Name:** `frontend/src/hooks/useExpenses.js` and `frontend/src/App.jsx`
- **Description:** After a successful `POST` (save committed to server), the app performed a background `fetchAll({ silent: true })` to refresh its lists. If *that* refresh failed (e.g. transient 500 on GET), `fetchAll` caught the error internally and returned normally without throwing. `addExpense`/`editExpense`/`removeExpense` therefore appeared to succeed completely, `App.jsx` showed `"New expense added successfully!"` (or `"Deleted ..."`), and the Transactions table silently showed stale data missing the newly created record with no Retry banner pointing out the sync gap.
- **Error Category:** `logical`
- **Severity:** `Medium`
- **Root Cause:** Conflating two distinct operations — (a) the write mutation (`POST`/`PUT`/`DELETE`), whose failure means the operation failed, and (b) the follow-up read refresh (`GET`), whose failure means the write succeeded on the server but local view sync failed. Because `fetchAll` swallowed its own errors and returned `undefined`, `App.jsx` could not distinguish full sync from partial sync.
- **Suggested Correction:**
  - Make `fetchAll` return a boolean (`true` on successful commit, `false` on failure or stale-drop) in addition to setting `error` state.
  - Add `runMutationWithRefresh(mutationFn)` in `useExpenses`: `const record = await mutationFn();` (throws on write failure) followed by `const refreshed = await fetchAll({ silent: true }); return { record, refreshed };`. Share it across `addExpense`, `editExpense`, and `removeExpense`.
  - In `App.jsx`, close the modal on a successful write either way, show `success` toast only when `refreshed === true`, and when `refreshed === false` show an honest `'info'` toast (`'Expense saved on server, but list refresh failed — use Retry to sync.'`, `'Changes saved on server...'`, or `'"<title>" was deleted on server, but list refresh failed — use Retry to sync.'`). Because `fetchAll` also set `error` state, the existing `.inline-error-banner` with a **Retry** button is rendered simultaneously, allowing one-click recovery.
  *(Implemented in `useExpenses.js` and `App.jsx`.)*
- **Verification Method:**
  - **Pre-fix repro** (`repro-frontend.cjs` with mock `POST` 201 and queued post-mutation `GET` 500): `postMutationRefreshFailureSwallowed = { postSucceeded: true, successToastText: "New expense added successfully!", uiRowCountAfterSuccessToast: 1, backendRowCount: 2 }`.
  - **Post-fix browser verification** (`post-fix-browser.cjs` Section C — all 3 checks PASS):
    - Add flow: modal closed, `.toast-info` text contains `"Expense saved on server, but list refresh failed"`, `successToastCountAfterAdd: 0` (no false `"added successfully"` toast), `.inline-error-banner` present containing `"Simulated failure refreshing list"`, stale table showed `1` row while mock backend had `2` (`staleRowCountBeforeRetry: 1`, `mockBackendCount: 2`).
    - Clicking inline **Retry** detached the banner and updated the table to `rowCountAfterRetry: 2`.
    - Delete flow with failing refresh showed honest info toast `"was deleted on server, but list refresh failed..."`.
    - Also covered by `run-e2e.cjs` offline and unreachable-server scenarios (all 10 E2E groups PASS).

---

### BUG-10 — Client-side validation accepted sub-paise / 3-decimal amounts and sent invalid POSTs

- **Issue ID:** BUG-10
- **File Name:** `frontend/src/utils/validation.js` (and `frontend/src/components/expenses/ExpenseForm.jsx` `<input min="0">`)
- **Description:** Client-side validation only checked that `Number(amount) > 0`. Entering `0.004` or `12.345` produced **zero** `.field-error` messages, closed the modal as if valid, and dispatched `POST /api/expenses` (which then either failed on the server after a round-trip or, pre-BUG-01-fix, created a ₹0 record). The number input also used `min="0"` which advertised zero as acceptable.
- **Error Category:** `logical`
- **Severity:** `Medium`
- **Root Cause:** Client validator duplicated only a subset of server rules (`Number(rawAmount)` + `num <= 0` check) without enforcing the decimal format pattern or maximum cap consistently, and `ExpenseForm` set native `min="0"` on the amount input.
- **Suggested Correction:**
  - Mirror the server rules in `frontend/src/utils/validation.js` using the same `AMOUNT_PATTERN` from `frontend/src/utils/money.js` and `LIMITS.AMOUNT_MAX` (`10,000,000`) from `constants.js`: blank → `'Please enter an amount.'`; boolean/array/object or non-finite → `'Amount must be a valid number.'`; `<= 0` → `'Amount must be greater than zero.'`; pattern mismatch → `'Amount must be a plain decimal number with at most 2 decimal places (e.g., 250 or 250.50).'`; over cap → `'Amount is too large. Maximum allowed is ₹1,00,00,000.'`.
  - Set native `<input min="0.01" max="10000000">` on `#expense-amount`, wire `aria-invalid` and `aria-describedby="amount-error"` (and equivalents for `title`, `category`, `date`, `description`), and display errors inside `<p className="field-error" id="amount-error">`.
  *(Implemented in `frontend/src/utils/validation.js` and `ExpenseForm.jsx`.)*
- **Verification Method:**
  - **Pre-fix repro** (`repro-frontend.cjs`): `clientValidationDecimals` showed `amount004AcceptedAndPosted: true`, `amount004ErrorsShown: []`, `totalPostsSent: 2` (`0.004` and `12.345` both POSTed), `storedAmountsInMock: [0, 12.35]`.
  - **Post-fix browser verification** (`post-fix-browser.cjs` Section D — all 6 checks PASS):
    - `minAttr` on `#expense-amount` is `"0.01"`.
    - All 6 invalid inputs — `'0.004'`, `'12.345'`, `'1e3'`, `'-5'`, `'0'`, `'10000001'` — were blocked in the open modal (`modalStillOpenAfterInvalid: true`) with **0 POST requests** (`postsDuringInvalid: 0`):
      - `'0.004'`, `'12.345'`, `'1e3'` → `"Amount must be a plain decimal number with at most 2 decimal places (e.g., 250 or 250.50)."`
      - `'-5'`, `'0'` → `"Amount must be greater than zero."`
      - `'10000001'` → `"Amount is too large. Maximum allowed is ₹1,00,00,000."`
      - Every invalid input had `aria-invalid: "true"` and `aria-describedby: "amount-error"`.
    - Minimum valid `'0.01'` was accepted, closed the modal, showed `.toast-success`, and sent exactly **1** POST (`postsAfterValid001: 1`).
  - **Automated tests:** `frontend/tests/validation.test.js` — 3 BUG-10/amount boundary tests (all PASS).

---

### BUG-11 — Analytics category share bars didn't match their percentage labels

- **Issue ID:** BUG-11
- **File Name:** `frontend/src/components/analytics/Analytics.jsx`
- **Description:** In the Category-wise Expense breakdown table, the colored share bar width was computed relative to the **largest category's spend** (`item.total / maxCategoryTotal`, with a minimum floor of `4%`) rather than the category's percentage of total spend. Consequently Rent's bar always filled `100%` of the track even when the label right next to it read `65.99%` (or `66.04%`), and small categories got artificially inflated `4%` bars. Visually comparing bar lengths against the percentage labels was misleading, and the track lacked ARIA progressbar semantics.
- **Error Category:** `logical`
- **Severity:** `Low`
- **Root Cause:** Reusing a "relative to peak" bar visualization (appropriate for comparing magnitudes on bar charts) inside a table column explicitly labeled "Share" with percentage-of-total labels (`item.percentage`).
- **Suggested Correction:** Compute `barWidth = Math.min(100, Math.max(0, Number(item.percentage) || 0))` and use `width: ${barWidth}%` for `.progress-fill` so bar width equals the printed share percentage. Add `role="progressbar"`, `aria-label="${item.category} share"`, `aria-valuenow={barWidth}`, `aria-valuemin={0}`, `aria-valuemax={100}` on `.progress-track`. *(Implemented in `Analytics.jsx` lines 119–143.)*
- **Verification Method:**
  - **Pre-fix repro** (`repro-frontend.cjs` → `findings.analyticsAndSidebar.shareBars` measured `barWidthPercentOfTrack` via `(fill.width / track.width) * 100` and `label` from `.share-pct-text`; also measured on a 33-record state with an added probe): Rent `.progress-fill` width was `barWidthPercentOfTrack: 100` (`100%` of track because Rent is `maxCategoryTotal`) while `.share-pct-text` showed the true share of grand total — `"65.99%"` on the 33-record probe state and `"66.04%"` on the canonical 32-record seed.
  - **Post-fix browser measurement** (`post-fix-browser.cjs` Section E, real DOM bounding boxes — all 3 checks PASS):
    - All **9** category rows have `role: "progressbar"` and `aria-valuenow` **exactly equal** to the numeric label (`ariaNow === labelPct` for all 9). Measured pixel bar widths match labels within `< 0.014` percentage points (max observed `diff` `0.01315` on Bills due to sub-pixel track width; test threshold `< 0.6%`).
    - Rent row: `barWidthPercentOfTrack: 66.04`, `label: "66.04%"`, `labelPct: 66.04`, `ariaNow: 66.04`, `diff: 0.00105`; Food row: `9.46` vs `"9.46%"`, `ariaNow: 9.46`.
    - Analytics retains its 4 KPI cards (`.stats-grid.stats-grid-4 .stat-card` count `4`).

---

### BUG-12 — Sidebar footer clipped and unreachable on short desktop viewports

- **Issue ID:** BUG-12
- **File Name:** `frontend/src/styles/index.css`
- **Description:** On desktop screens with short vertical height (e.g. browser window not maximized on a 768px-tall laptop, or landscape displays resized to `1280×500`, `1280×450`, `1280×400`), the fixed-height `.sidebar` had `overflow-y: visible` (no scroll container). Its content (`scrollHeight: 510px`) exceeded the viewport (`500px` or less) and the `.sidebar-footer` (storage/tip card and credits at the bottom) extended below the bottom edge of the screen with no way to scroll down to it.
- **Error Category:** `logical`
- **Severity:** `Medium`
- **Root Cause:** `.sidebar` was styled as `position: fixed; height: 100vh;` (or `inset` equivalent) without `overflow-y: auto`, and flex children lacked `flex-shrink: 0` protection, so overflowing content was neither scrollable nor compressed properly.
- **Suggested Correction:** Set `.sidebar { overflow-y: auto; overscroll-behavior: contain; }` (so scrolling inside the sidebar never chains to the page body), and add `flex-shrink: 0` to `.sidebar-brand`, `.sidebar-add-btn`, and `.sidebar-footer` so header/CTA/footer keep their natural size while the middle nav region allows clean scrolling. *(Implemented in `frontend/src/styles/index.css`.)*
- **Verification Method:**
  - **Pre-fix repro** (`repro-layout-edge.cjs` → `out.sidebar_1280x500` and `repro-round2.cjs` / `repro-round3.cjs` real layout measurements):
    - `sidebar_1280x500`: `footerBottom: 510`, `sidebarOverflowY: "visible"`, `sidebarScrollHeight: 510`, `sidebarClientHeight: 500`, `footerClippedOutsideViewport: true` (and `repro-round2.cjs` `shortDesktopSidebar` confirmed `footerReachableByPageScroll: false` since `.sidebar` is fixed).
    - `sidebar_1280x450` and `sidebar_1280x400` likewise had `sidebarOverflowY: "visible"` and `footerClippedOutsideViewport: true` (`footerBottom: 510` in both).
    - At `1280×560` (`repro-frontend.cjs` `analyticsAndSidebar.sidebarMetrics`): `sidebarClientHeight: 560`, `footerBottom: 540` — fit without scrolling.
  - **Post-fix browser verification** (`post-fix-browser.cjs` Section F — all 4 checks PASS):
    - `1280×500`: `overflowY: "auto"`, `scrollHeight: 530`, `clientHeight: 500`, programmatic sidebar scroll `scrollTop: 30` brings footer to `footerBottomAfterScroll: 480` (fully in viewport, `footerFullyInViewportAfterScroll: true`).
    - `1280×450`: `overflowY: "auto"`, `scrollTop: 80`, footer bottom `430` (≤ 450, fully visible).
    - `1280×400`: `overflowY: "auto"`, `scrollTop: 130`, footer bottom `380` (≤ 400, fully visible).
    - `1280×560` (fits without scrolling): `scrollTop: 0`, `footerBottomBeforeScroll: 540` (≤ 560).

---

### BUG-13 — HTTP 200 with JSON `null` crashed React render to a blank white screen

- **Issue ID:** BUG-13
- **File Name:** `frontend/src/hooks/useExpenses.js` and `frontend/src/main.jsx` (missing error boundary)
- **Description:** If an API endpoint (or a misconfigured proxy/gateway returning a JSON body of `null` with HTTP 200) returned `null` for `GET /api/expenses`, `useExpenses` accepted it as valid data (`setExpenses(null)` — or `summary: null` flow) and React crashed during render when child components accessed array methods/properties on `null` (`.length`, `.filter`, etc.). Because the app had **no React Error Boundary** mounted in `main.jsx`, React unmounted the entire component tree and left a **completely blank white page** with an uncaught `TypeError` in the console — with no Retry button and no recovery short of manually reloading.
- **Error Category:** `runtime`
- **Severity:** `Medium`
- **Root Cause:** `useExpenses` trusted `response.json()` to match TypeScript-less shape expectations (`Array.isArray` and summary object checks were missing) and treated `null` as truthy-loadable state; `main.jsx` rendered `<App />` directly without wrapping it in an error boundary.
- **Suggested Correction:**
  - Add `isValidSummaryPayload(value)` in `useExpenses` checking `value !== null && typeof value === 'object' && !Array.isArray(value) && typeof value.totalExpenses === 'number'`.
  - After `Promise.all` resolves (and the request is still the latest), validate `Array.isArray(expenseList) && isValidSummaryPayload(analyticsSummary)`. If invalid, throw `new ApiError('Unexpected response from the server. Expected a list of expenses and an analytics summary.', 200)` *inside* the `try` block so the existing `catch` routes it to `error` state: on initial load (no prior data) this renders the full `.server-error-card` with **Retry Connection** button; on refresh with existing data it renders the `.inline-error-banner` with **Retry** while keeping the current UI intact.
  - Create `frontend/src/components/ui/ErrorBoundary.jsx` (class component using `getDerivedStateFromError` + `componentDidCatch`, rendering a friendly card with **Try Again** and **Reload Application** recovery buttons) and mount it in `frontend/src/main.jsx` wrapping `<ToastProvider><App /></ToastProvider>` inside `<StrictMode>`.
  *(Implemented in `useExpenses.js`, `ErrorBoundary.jsx`, and `main.jsx`.)*
- **Verification Method:**
  - **Pre-fix repro** (`repro-security-shape.cjs` with Playwright fulfilling `GET /api/expenses` with HTTP `200` and body `'null'`): `frontendUnexpectedShape = { blankScreen: true, pageErrors: ["Cannot read properties of null (reading 'length')"] }` — `#root` innerText was completely empty.
  - **Post-fix browser verification** (`post-fix-browser.cjs` Section G — all 4 checks PASS):
    - With `listRawOverride = 'null'` (HTTP 200): `.server-error-card` rendered (`blankScreen: false`, heading `"Cannot connect to the SmartSpend server"`, detail `"Unexpected response from the server. Expected a list of expenses and an analytics summary."`), and `pageErrors: []` (**zero uncaught page errors**).
    - Clearing the override and clicking **Retry Connection** recovered cleanly to the Dashboard `.stats-grid .stat-card` (`recovered: true`).
    - With `summary` overridden to `'null'` on manual refresh: `.inline-error-banner` appeared containing `"Unexpected response from the server"` while Dashboard stat cards remained rendered (`bannerWhenSummaryNull: true`, `stillRenderedOnSummaryNull: true`).
  - **E2E regression:** `run-e2e.cjs` `"Backend unreachable error screen + Retry recovery works"` also passes.

---

## 5. Phase 1 — Feature & API Verification (Executed Live)

All Phase 1 checks below were **actually executed** against the running backend (`node server.js` on `http://localhost:5000`, new code) and frontend (`Vite` dev server on `http://localhost:5173`), plus isolated automated suites. Evidence files live alongside the test scripts used during the session; the summarized outcomes are reproducible with the commands in Section 8.

### 5.1 Feature verification matrix

| Required feature | How it was tested (live / browser) | Observed result | Status |
|---|---|---|---|
| **Add expense** | `POST /api/expenses` via live API suite (`Live API Coffee Test`, amount `"250.50"`), UI Add form via `run-e2e.cjs` and `post-fix-browser.cjs` | `201 Created`, unique `randomUUID` `id`, numeric `amount: 250.5`, `createdAt === updatedAt`, persisted on disk and visible in UI after refresh; UI shows `.toast-success` `"New expense added successfully!"` | PASS |
| **Edit expense** | `PUT /api/expenses/:id` changing title, amount `250.5 → 500.25`, category `Food → Entertainment`; UI Edit via `run-e2e.cjs` (`Edit expense <title>` button) | `200 OK`, `id` and `createdAt` unchanged (`2026-12-29T15:54:06.893Z`), `updatedAt` advanced (`...06.967Z`), new values persisted; UI shows `"Expense updated successfully!"` and updated row on `GET /api/expenses/:id` | PASS |
| **Delete expense** | `DELETE /api/expenses/:id` on probe records; UI ConfirmDialog Cancel & Confirm in both `post-fix-browser.cjs` (Section J) and `run-e2e.cjs` | `200 OK` `{ message, expense }`; subsequent `GET /:id` → `404`, repeat `DELETE` → `404` (without touching file). Cancel keeps record on server (`200`); Confirm shows `.toast-success` `Deleted "<title>"`. | PASS |
| **View all expenses** | `GET /api/expenses` and Transactions view (`ExpensesView` + `ExpenseTable`) | Returns full JSON array (canonical seed = 32 records), default sort newest-first (`date` desc, `createdAt` desc). Dashboard Recent table shows exactly 5 newest rows (`<table class="expense-table recent-table">`). | PASS |
| **Search** | Server `GET /api/expenses?search=...` and UI `#filter-search` (`post-fix-browser.cjs` Sections I, J, K) | Case-insensitive substring on **title OR description**. `search=Weekend` matched 4 seed rows including `"Dinner at Italian Bistro"` (title does not contain `Weekend`, description `"Weekend dinner outing"` does). Unique description keyword `"registration"` / probe token found exact 1 record. Removable chip `aria-label="Remove search filter"` clears input to `""`. | PASS |
| **Category filter** | `GET /api/expenses?category=Food` and `#filter-category` dropdown + chip | Returns only `Food` records (6 on seed, 7 with probe added; sorted by amount desc top 3 `[3120, 2840.5, 2690]` with `nonIncreasing: true`). Client filtered count and paise-exact filtered total matched API (`₹12,409` with ₹88.50 probe present; `₹12,320.5` canonical Food total). Chip `Remove category filter` resets dropdown. | PASS |
| **Date filter** | `GET /api/expenses?date=2026-12-03` and `#filter-date` input + chip | Exact `YYYY-MM-DD` match (`allMatchDate: true`; on seed `2026-12-03` returns `Supermarket Groceries`). Removable `Remove date filter` chip works. | PASS |
| **Total expenses** | `summary.totalExpenses` vs sum of `amount` and Dashboard KPI card | Canonical seed `130217.5` (`₹1,30,217.5` in `en-IN` INR format), computed in integer paise — verified exact against independent sum. Dashboard has exactly **3** `.stats-grid .stat-card` KPIs. | PASS |
| **Category-wise totals** | `summary.categorySummary` and Analytics donut + breakdown table | 9 categories with spend on seed, sorted descending by `total`, each `{ category, total, count, percentage }` computed from paise ratios; top is Rent `{ total: 86000, count: 6, percentage: 66.04 }`; categories with 0 spend omitted; donut renders 9 `.donut-slice` elements. | PASS |
| **Analytics updating after every modification** | Live `GET /api/analytics/summary` snapshots before/after POST, PUT, and DELETE (`live-api-evidence.json`, `live-queries-evidence.json`) | Canonical baseline: `totalExpenses: 130217.5`, Food `12320.5`, Entertainment `3229`, `transactionCount: 32`. **POST** `250.50` Food → `totalDelta: 250.5` (expected `250.5`, new total `130468`), `countDelta: 1` (`33`), `currentMonthDelta: 250.5`, `foodCategoryTotal: 12571` (`foodMatchesListFilter: true`), `newestRecentIsCreated: true`. **PUT** that record to `500.25` Entertainment → relative to baseline `totalDelta: 500.25` (`expectedDelta: 500.25`, new total `130217.5 + 500.25 = 130717.75` — see note below), `countUnchanged: true` (still `33` records), `foodBackToInitial: true` (Food back to `12320.5`), `entertainmentDelta: 500.25` (`expectedEntertainmentDelta: 500.25`). **DELETE** probe → `deletedIdAbsentInRecent: true`, `deletedIdGoneFromList: true`, `getDeletedReturns404: true`, and back to `130217.5` / `32` records. Separate `₹199.99` Education probe in `live-queries-evidence.json`: `analyticsExactDeltaOnDelete = { deleteStatus: 200, countDelta: 1, totalDelta: 199.99, expectedTotalDelta: 199.99, educationCategoryDelta: 199.99, transactionCountBackTo32: true }`. Failed PUT (`0.004` → `400`) left record unchanged. | PASS |
| **Frontend operations connected to Express** | Browser UI CRUD via Vite proxy `/api/*` → `http://localhost:5000` (`run-e2e.cjs`, `post-fix-browser.cjs` Sections I–K) | All UI mutations appear in `backend/data/expenses.json` and in direct `fetch('http://localhost:5000/api/...')` calls; offline interception of `http://localhost:5173/api/**` triggers the real error screen (never fake local success). | PASS |
| **JSON persistence across a real backend restart** | `review/live-restart-persistence.cjs` — real `taskkill /F` of Node PID and fresh `node server.js` process | See detailed Section 5.4 — **PASS**. | PASS |
| **Loading indicators** | Browser DOM inspection during initial load and refresh | Initial load renders `DashboardSkeleton` (`<DashboardSkeleton />` while `loading` is true) instead of fake zeros; manual refresh sets `refreshing: true` on Topbar refresh button (`refreshing` prop); submitting forms show spinner/`Saving...` label with disabled Submit button. | PASS |
| **Validation messages** | Live 14+ invalid `POST` payloads + `PUT` invalid payload; UI 6 invalid amounts and E2E empty-form submit | Server returns `400` `{ message: "Validation failed. Please fix the highlighted fields.", errors: { <field>: <message> } }` with exact per-field messages (Section 5.3). UI blocks invalid inputs pre-network with `.field-error` elements, `aria-invalid`, `aria-describedby`, and maps server `errors` onto form fields inside `.form-alert-error` context. | PASS |
| **Empty states** | `run-e2e.cjs` true-empty-database test (writes `[]` to isolated test state, then restores) and `post-fix-browser.cjs` filtered empty state | Zero-expense state: Dashboard KPIs show `₹0`, 0 `.donut-slice` elements, `.recent-card .empty-state` visible, CTA **Add Your First Expense** button on Transactions opens modal. Filtered-to-zero state shows empty state with **Clear All Filters** button, which restores all 32 rows on click. | PASS |
| **Error handling** | Offline simulation (`page.route` abort on `http://localhost:5173/api/**`), backend 500/503 injections, malformed JSON, corrupted `expenses.json` (isolated file) | Initial load failure shows `.server-error-card` `"Cannot connect to the SmartSpend server"` with **Retry Connection** (clicking Retry after server is reachable recovers). Subsequent failures with existing data show `.inline-error-banner` (`role="alert"`) with **Retry** without blanking the page. Server errors return consistent JSON without stack traces. | PASS |

> **Arithmetic check of the PUT delta above:** Baseline = `32` seed records summing to `130217.5`. POST adds a `33rd` record of `250.5` (Food) → `130468.0`. PUT updates that same `33rd` record in place from `250.5` Food to `500.25` Entertainment → total becomes `130217.5 + 500.25 = 130717.75` (`totalDelta` vs baseline = `+500.25`), record count stays `33` (`countUnchanged: true` relative to the post-POST count), Food loses the probe (`12320.5` again), and Entertainment gains `500.25` (`3229 → 3729`). In integer paise this is exact with zero floating-point residue, and category totals always match `GET /api/expenses?category=<cat>` sums (`foodMatchesListFilter: true`, `foodBackToInitial: true`).

### 5.2 REST API endpoint verification matrix

All responses share `Content-Type: application/json; charset=utf-8` (for JSON bodies) and security headers `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`.

| Method & Endpoint | Success behavior | Verified error / edge behavior | Unique IDs, 404, malformed & JSON consistency |
|---|---|---|---|
| `GET /api/health` | `200` `{"status":"ok","service":"SmartSpend API"}` | — | Consistent JSON envelope; tested with and without `Origin`. |
| `GET /api/expenses` | `200` JSON array of expense objects (default `date` desc, `createdAt` desc); supports `search` (title OR description, case-insensitive), `category` (`All`/empty = all), `date` (exact `YYYY-MM-DD`), `sortBy` (`date`\|`amount`\|`title`, default `date`), `order` (`asc`\|`desc`, default `desc`) | `500` generic JSON on file read failure; ignores unknown query params safely | Invalid `sortBy` falls back to `'date'`; invalid `order` falls back to `'desc'` (never crashes). |
| `GET /api/expenses/:id` | `200` expense object `{ id, title, amount, category, date, description, createdAt, updatedAt }` | Missing ID → `404` `{ "message": "Expense not found with the given ID." }` (including path-traversal-like `:id` such as `..%2F..%2Fpackage.json` — never escapes data model) | `encodeURIComponent` used on client; non-UUID strings handled safely as IDs. |
| `POST /api/expenses` | `201` full created object (server generates `id` via `crypto.randomUUID()`, sets `createdAt`/`updatedAt` ISO strings, defaults `description` to `""`, trims strings) | `400` validation envelope `{ message, errors }`; `400` malformed JSON `{ message: "Invalid JSON payload in request body." }`; `400` array/`null`/`text/plain` body (`errors.body: "Request body must be a valid JSON object."`); `413` `{ message: "Request payload is too large." }` (>100 KB); `500` on write failure | IDs guaranteed unique (`randomUUID` + uniqueness check in `createExpense`); 30 parallel live POSTs → `all201: true, uniqueIds: true, allPersistedOnDisk: true` (40 parallel in unit test too). Mass assignment of `id`/`createdAt`/`updatedAt`/extra fields stripped. |
| `PUT /api/expenses/:id` | `200` full updated object (`id` and `createdAt` preserved, `updatedAt` refreshed, all editable fields replaced from validated payload) | Missing ID → `404` `{ message: "Expense not found with the given ID." }` **checked before body validation** (also returns 404 for invalid body on missing ID, and never touches disk). Invalid body on existing ID → `400` `{ message, errors }` and **record left unchanged** (verified `amountStill: 500.25`, `titleStill: "Live API Coffee Updated"` after failed `0.004` PUT). | Consistent JSON; no partial mutation on failed validation. |
| `DELETE /api/expenses/:id` | `200` `{ "message": "Expense deleted successfully.", "expense": { ...deletedRecord } }` | Missing/already-deleted ID → `404` `{ message: "Expense not found with the given ID." }` with **no file rewrite** (`mtimeUnchangedOn404: true`) | Verified in live cross-process restart test and Postman lifecycle. |
| `GET /api/analytics/summary` | `200` `{ totalExpenses, currentMonthExpenses, previousMonthExpenses, currentMonthTransactions, transactionCount, averageExpense, categorySummary[], monthlySummary[6], topCategory, recentTransactions[5], generatedAt }` | `500` generic JSON on file read failure | `recentTransactions` uses exact same `sortByNewest` (`compareNewestFirst`) comparator as default list. Empty DB → `0` totals, `averageExpense: 0`, `categorySummary: []`, `topCategory: null`, 6 zero buckets (unit-tested). |
| Unknown routes & methods under `/api` | — | `404` JSON `{ "message": "API endpoint not found: <METHOD> <originalUrl>" }` (verified for `GET /api/nonexistent` and `PATCH /api/expenses`) | Never returns Express HTML 404 page. |

### 5.3 Complete validation rules and exact server messages

| Field | Rules (in evaluation order) | Exact `errors.<field>` messages on `400` |
|---|---|---|
| Body root | Must be a JSON object (not `null`, not an array, not non-JSON text) | `body`: `"Request body must be a valid JSON object."` |
| `title` | Required non-empty string after `.trim()`, max 100 chars after trim | `"Title is required and cannot be empty."` / `"Title must be at most 100 characters."` |
| `amount` | 1) missing/null/blank string → required; 2) boolean/array/object → positive-number message; 3) non-string/number or `!Number.isFinite` → valid-number message; 4) `<= 0` → greater-than-zero message; 5) fails `/^\d+(\.\d{1,2})?$/` → plain-decimal message; 6) `> 10,000,000` → max-cap message. Minimum accepted is `0.01`. | `"Amount is required."` / `"Amount must be a valid positive number."` / `"Amount must be a valid number."` / `"Amount must be greater than zero."` / `"Amount must be a plain decimal number with at most 2 decimal places (min 0.01, e.g., 250 or 250.50)."` / `"Amount cannot exceed 1,00,00,000."` |
| `category` | Required after trim, must be one of `Food, Travel, Shopping, Rent, Bills, Entertainment, Healthcare, Education, Others` | `"Category is required."` / `"Category must be one of: Food, Travel, Shopping, Rent, Bills, Entertainment, Healthcare, Education, Others."` |
| `date` | Required, strict `YYYY-MM-DD` (zero-padded) and real calendar date via UTC round-trip check (rejects `2026-02-30`, `2026-13-01`, `2026-1-5`) | `"Date is required."` / `"Date must be a valid calendar date in YYYY-MM-DD format."` |
| `description` | Optional (defaults to `""`), must be string if provided, `.trim()` max 300 chars | `"Description must be a text string."` / `"Description must be at most 300 characters."` |

**Other non-validation error envelopes:**
- Malformed JSON syntax → `400` `{ "message": "Invalid JSON payload in request body." }`
- Payload > `100kb` → `413` `{ "message": "Request payload is too large." }`
- Unknown route → `404` `{ "message": "API endpoint not found: <METHOD> <URL>" }`
- Unexpected server / filesystem error → `500` `{ "message": "Internal server error while processing your request." }` (full error logged only server-side via `console.error('[Server Error]', err)`).

### 5.4 Real cross-process persistence across a real backend restart

Executed with `node review/live-restart-persistence.cjs` (writes `review/restart-persistence-evidence.json`). Unlike an in-process test, this test **killed the operating-system process** and started a brand-new Node process reading from disk:

| Step | Action | Real observed result |
|---|---|---|
| 1 | Fresh backend process started (new code) | OS PID **2656**, `GET /api/health` → `200` `{ "status": "ok", "service": "SmartSpend API" }` |
| 2 | `POST /api/expenses` marker record | `201 Created`, `"id": "af167c6e-b272-4c6d-8f71-0efb4744c3f1"`, `"title": "Restart Persistence Marker"`, `"amount": 432.1`, `"category": "Education"`, `"date": "2026-12-29"` |
| 3 | Marker verified on disk before kill | `found: true` in `backend/data/expenses.json`; totals `totalExpenses: 130749.6`, `transactionCount: 34` |
| 4 | **Force-killed backend process** (`taskkill /PID 2656 /T /F`) | `confirmedOffline: true` (HTTP requests failed while process was down — proving process death, not an in-memory mock) |
| 5 | **Started brand-new backend process** (`node server.js`) | New OS PID **28336** (still serving the API at the end of this session); `GET /api/health` → `200` |
| 6 | `GET /api/expenses/af167c6e-...` after restart | **`200 OK`** with identical record (`amount: 432.1`, `createdAt: "2026-12-29T15:53:26.633Z"` unchanged) |
| 7 | `GET /api/analytics/summary` after restart | `totalExpenses: 130749.6`, `transactionCount: 34` — `matchesBeforeKillTotals: true`, `markerInRecent: true` |
| 8 | Cleanup: `DELETE` marker + repeat `DELETE` | First `200` with `{ message, expense }`; second **`404`** `{ message: "Expense not found with the given ID." }` with `mtimeUnchangedOn404: true` |
| 9 | Removed leftover test record found in DB from pre-session manual testing: `"Movie"` (`id: "189bfe2a-eada-4834-98b8-8e28b8474abd"`, `₹100` Entertainment, dated `2026-12-29`) | `DELETE` returned **`200`** (`"Expense deleted successfully."`), restoring the canonical seed |
| 10 | Final canonical seed check | `countOnDisk: 32`, `apiListCount: 32`, `totalExpenses: 130217.5`, `currentMonthExpenses: 24079.5`, `previousMonthExpenses: 27150`, `transactionCount: 32`, `categoryCount: 9`, `topCategory: { category: "Rent", total: 86000, count: 6, percentage: 66.04 }`, `isCanonical32: true` |

> **Data hygiene note:** Before this verification session's restart test, `expenses.json` contained one leftover test record titled **`"Movie"`** (`₹100`, Entertainment, id `189bfe2a-eada-4834-98b8-8e28b8474abd`) plus a restart marker (total 34 records). Both were cleanly deleted via `DELETE /api/expenses/:id` (HTTP 200 each), restoring `backend/data/expenses.json` to the **canonical 32-record seed** (`totalExpenses: 130217.5`, `currentMonthExpenses: 24079.5`). All subsequent suites (live API, Postman collection, browser tests, E2E) left it at exactly 32 records.

### 5.5 Postman request & response examples (real captured traffic)

The examples below were captured from real HTTP calls against `http://localhost:5000` (`live-api-evidence.json` and `postman-collection-evidence.json`). They match what you see in Postman when running `SmartSpend.postman_collection.json`.

#### A. Health Check — `GET /api/health`

**Request**
```http
GET http://localhost:5000/api/health
Accept: */*
```
**Response** — `200 OK` (`content-type: application/json; charset=utf-8`, `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy: no-referrer`)
```json
{
  "status": "ok",
  "service": "SmartSpend API"
}
```

#### B. Create Expense — `POST /api/expenses`

**Request**
```http
POST http://localhost:5000/api/expenses
Content-Type: application/json

{
  "title": "Live API Coffee Test",
  "amount": "250.50",
  "category": "Food",
  "date": "2026-12-29",
  "description": "Live cappuccino verification note"
}
```
**Response** — `201 Created`
```json
{
  "id": "0eaec0a0-2e84-4367-9df0-5954adde0157",
  "title": "Live API Coffee Test",
  "amount": 250.5,
  "category": "Food",
  "date": "2026-12-29",
  "description": "Live cappuccino verification note",
  "createdAt": "2026-12-29T15:54:06.893Z",
  "updatedAt": "2026-12-29T15:54:06.893Z"
}
```

#### C. Get All (Filtered) — `GET /api/expenses?search=rent` and Get By ID — `GET /api/expenses/:id`

**Request (Get By ID)**
```http
GET http://localhost:5000/api/expenses/e40c0ca3-603f-4b0d-ad0e-47d3504c4cbb
```
**Response** — `200 OK`
```json
{
  "id": "e40c0ca3-603f-4b0d-ad0e-47d3504c4cbb",
  "title": "Dinner at Italian Bistro",
  "amount": 1350,
  "category": "Food",
  "date": "2026-12-14",
  "description": "Weekend dinner outing",
  "createdAt": "2026-12-29T14:24:04.883Z",
  "updatedAt": "2026-12-29T14:24:04.883Z"
}
```

**Missing ID** — `GET http://localhost:5000/api/expenses/00000000-0000-4000-8000-000000000000` → **`404 Not Found`**
```json
{
  "message": "Expense not found with the given ID."
}
```

#### D. Update Expense — `PUT /api/expenses/:id`

**Request**
```http
PUT http://localhost:5000/api/expenses/0eaec0a0-2e84-4367-9df0-5954adde0157
Content-Type: application/json

{
  "title": "Live API Coffee Updated",
  "amount": 500.25,
  "category": "Entertainment",
  "date": "2026-12-29",
  "description": "Updated via PUT"
}
```
**Response** — `200 OK` (`id` and `createdAt` preserved, `updatedAt` changed)
```json
{
  "id": "0eaec0a0-2e84-4367-9df0-5954adde0157",
  "title": "Live API Coffee Updated",
  "amount": 500.25,
  "category": "Entertainment",
  "date": "2026-12-29",
  "description": "Updated via PUT",
  "createdAt": "2026-12-29T15:54:06.893Z",
  "updatedAt": "2026-12-29T15:54:06.967Z"
}
```

**Failed validation on PUT** — body with `"amount": 0.004` → **`400 Bad Request`** (record unchanged afterwards):
```json
{
  "message": "Validation failed. Please fix the highlighted fields.",
  "errors": {
    "amount": "Amount must be a plain decimal number with at most 2 decimal places (min 0.01, e.g., 250 or 250.50)."
  }
}
```

#### E. Delete Expense — `DELETE /api/expenses/:id`

**Request**
```http
DELETE http://localhost:5000/api/expenses/0eaec0a0-2e84-4367-9df0-5954adde0157
```
**Response** — `200 OK`
```json
{
  "message": "Expense deleted successfully.",
  "expense": {
    "id": "0eaec0a0-2e84-4367-9df0-5954adde0157",
    "title": "Live API Coffee Updated",
    "amount": 500.25,
    "category": "Entertainment",
    "date": "2026-12-29",
    "description": "Updated via PUT",
    "createdAt": "2026-12-29T15:54:06.893Z",
    "updatedAt": "2026-12-29T15:54:06.967Z"
  }
}
```

#### F. Analytics Summary — `GET /api/analytics/summary`

**Response (canonical 32-record seed)** — `200 OK`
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
    { "category": "Food", "total": 12320.5, "count": 6, "percentage": 9.46 },
    { "category": "Shopping", "total": 8999, "count": 3, "percentage": 6.91 },
    { "category": "Travel", "total": 5530, "count": 4, "percentage": 4.25 },
    { "category": "Education", "total": 4899, "count": 3, "percentage": 3.76 },
    { "category": "Bills", "total": 4250, "count": 3, "percentage": 3.26 },
    { "category": "Healthcare", "total": 3540, "count": 3, "percentage": 2.72 },
    { "category": "Entertainment", "total": 3229, "count": 3, "percentage": 2.48 },
    { "category": "Others", "total": 1450, "count": 1, "percentage": 1.11 }
  ],
  "monthlySummary": [
    { "month": "2026-07", "label": "Jul", "fullLabel": "Jul 2026", "total": 15590, "count": 3, "isCurrentMonth": false },
    { "month": "2026-08", "label": "Aug", "fullLabel": "Aug 2026", "total": 18610, "count": 3, "isCurrentMonth": false },
    { "month": "2026-09", "label": "Sep", "fullLabel": "Sep 2026", "total": 21089, "count": 5, "isCurrentMonth": false },
    { "month": "2026-10", "label": "Oct", "fullLabel": "Oct 2026", "total": 23699, "count": 6, "isCurrentMonth": false },
    { "month": "2026-11", "label": "Nov", "fullLabel": "Nov 2026", "total": 27150, "count": 7, "isCurrentMonth": false },
    { "month": "2026-12", "label": "Dec", "fullLabel": "Dec 2026", "total": 24079.5, "count": 8, "isCurrentMonth": true }
  ],
  "topCategory": { "category": "Rent", "total": 86000, "count": 6, "percentage": 66.04 },
  "recentTransactions": [
    {
      "id": "e40c0ca3-603f-4b0d-ad0e-47d3504c4cbb",
      "title": "Dinner at Italian Bistro",
      "amount": 1350,
      "category": "Food",
      "date": "2026-12-14",
      "description": "Weekend dinner outing",
      "createdAt": "2026-12-29T14:24:04.883Z",
      "updatedAt": "2026-12-29T14:24:04.883Z"
    }
  ],
  "generatedAt": "2026-12-29T16:18:45.712Z"
}
```
*(Note: `recentTransactions` array is abbreviated above to its first element for brevity — the real response contains all 5 newest records; `generatedAt` is the real ISO timestamp from a live `GET /api/analytics/summary` call.)*

#### G. Error-case Postman examples (all executed live)

| Request | Status | Actual JSON response body |
|---|---|---|
| `POST /api/expenses` with `{}` (all fields missing) | `400` | `{ "message": "Validation failed. Please fix the highlighted fields.", "errors": { "title": "Title is required and cannot be empty.", "amount": "Amount is required.", "category": "Category is required.", "date": "Date is required." } }` |
| `POST /api/expenses` with `amount: 0.004` | `400` | `{ "message": "Validation failed. Please fix the highlighted fields.", "errors": { "amount": "Amount must be a plain decimal number with at most 2 decimal places (min 0.01, e.g., 250 or 250.50)." } }` |
| `POST /api/expenses` with `amount: true` | `400` | `{ "message": "Validation failed. Please fix the highlighted fields.", "errors": { "amount": "Amount must be a valid positive number." } }` |
| `POST /api/expenses` body `{"title": "Unclosed JSON", "amount": 10,` | `400` | `{ "message": "Invalid JSON payload in request body." }` |
| `POST /api/expenses` body `[1, 2, 3]` or `null` or `Content-Type: text/plain` | `400` | `{ "message": "Validation failed. Please fix the highlighted fields.", "errors": { "body": "Request body must be a valid JSON object." } }` |
| `POST /api/expenses` body > 100 KB | `413` | `{ "message": "Request payload is too large." }` |
| `PATCH /api/expenses` | `404` | `{ "message": "API endpoint not found: PATCH /api/expenses" }` |
| `GET /api/nonexistent` | `404` | `{ "message": "API endpoint not found: GET /api/nonexistent" }` |

#### Updated Postman Collection — `SmartSpend.postman_collection.json`

The collection at the project root preserves `baseUrl` (`http://localhost:5000/api`), `expenseId`, and the **Create Expense** test script that stores `body.id` into `expenseId` (extended with extra assertions). It now contains **15 requests** in safe top-to-bottom execution order:

| # | Request name | Method & path | Expected status |
|---|---|---|---|
| 1 | Health Check | `GET {{baseUrl}}/health` | `200` |
| 2 | Get All Expenses | `GET {{baseUrl}}/expenses` (5 optional query params disabled by default) | `200` |
| 3 | Search Expenses (Title or Description) | `GET {{baseUrl}}/expenses?search=registration` | `200` |
| 4 | Filter by Category & Sort by Amount | `GET {{baseUrl}}/expenses?category=Food&sortBy=amount&order=desc` | `200` |
| 5 | Filter by Exact Date | `GET {{baseUrl}}/expenses?date=2026-12-03` | `200` |
| 6 | Get Analytics Summary | `GET {{baseUrl}}/analytics/summary` | `200` |
| 7 | Create Expense | `POST {{baseUrl}}/expenses` (sets `expenseId` variable) | `201` |
| 8 | Get Expense By ID | `GET {{baseUrl}}/expenses/{{expenseId}}` | `200` |
| 9 | Update Expense | `PUT {{baseUrl}}/expenses/{{expenseId}}` | `200` |
| 10 | Delete Expense | `DELETE {{baseUrl}}/expenses/{{expenseId}}` | `200` |
| 11 | Validation Error Example (400) | `POST {{baseUrl}}/expenses` (empty title, -100, bad category, 2026-02-30) | `400` |
| 12 | Sub-paise Amount Rejected (400) | `POST {{baseUrl}}/expenses` (`amount: 0.004`) | `400` |
| 13 | Get Missing Expense By ID (404) | `GET {{baseUrl}}/expenses/00000000-0000-4000-8000-000000000000` | `404` |
| 14 | Malformed JSON Body (400) | `POST {{baseUrl}}/expenses` (truncated raw JSON) | `400` |
| 15 | Unknown API Route (404) | `GET {{baseUrl}}/nonexistent` | `404` |

**Live execution result of the collection itself** (`review/verify-postman.cjs` — substituted `{{baseUrl}}` and `{{expenseId}}`, ran every HTTP request against the live server, and executed every embedded `pm.test` script with a strict Chai-compatible matcher):
- **15/15 requests passed** all expected statuses.
- **30/30 `pm.test` assertions passed** (2 per request).
- `Delete Expense` (item 10) deleted the record created by `Create Expense` (item 7), so after the full run the live database was still at the canonical **32** records (`totalExpenses: 130217.5`).

---

## 6. Potential Risks Reviewed but NOT Reproduced

The items below were considered during code review or observed under special conditions, but **did not reproduce as actual application bugs** in supported operation. They are intentionally **excluded** from the BUG-01..BUG-13 count. Where cheap, non-breaking hardening improved robustness, we applied it and tested the hardening — without claiming a pre-fix user-facing failure was reproduced.

| ID | Potential risk / hypothesis | Why it is NOT a reproduced bug | Mitigation applied / current status | Verification of hardening (or how to reason about it) |
|---|---|---|---|---|
| **R-01** | **`fetch` requests could hang forever on a dead/hung socket** (no timeout on `fetch` in `expenseApi.js` originally — UI would spin indefinitely on a half-open TCP connection) | In normal local Express usage all requests completed or failed promptly; we did not observe a naturally occurring hung socket during feature testing. Identified by inspection as a resilience gap, not a reproduced runtime failure. | **Hardened anyway:** `request(endpoint, options, timeoutMs = DEFAULT_TIMEOUT_MS)` uses `DEFAULT_TIMEOUT_MS = 15000` (15s) `AbortController`, forwards external `options.signal` to the internal controller, distinguishes timeout (`'The request timed out. Please check your connection and try again.'`, status `0`) from caller cancellation (`'The request was cancelled.'`, status `0`) from network failure (`'Cannot reach the server. Please make sure the backend is running on port 5000.'`, status `0`), and always clears the timer and removes signal listeners in `finally`. | Unit tests `request aborts hanging requests after timeoutMs and reports a timeout error` and `request respects caller-provided AbortSignal cancellation` (PASS in `expenseApi.test.js`); **real Edge browser check** (`post-fix-browser.cjs` Section H, `DEFAULT_TIMEOUT_MS === 15000`, hanging route aborted with timeout message & status `0` in ~492ms when using a 250ms test timeout, caller `AbortSignal` after 40ms produced `"The request was cancelled."` — all PASS). |
| **R-02** | **Two separate OS backend processes writing to the same `expenses.json` simultaneously** could lose updates (last-writer-wins across processes, since `writeQueue` is in-memory per Node process) | Supported deployment runs **one** backend instance on port 5000 (second instance fails fast with `EADDRINUSE`). We never ran two backend processes intentionally mutating one file, and never observed cross-process corruption. | **Documented limitation + per-process safety:** `db.js` header comment and README state clearly: *run only one backend instance per data file*. Within one process, the promise `writeQueue` serializes all read-modify-write cycles and atomic temp-file renames prevent torn writes. `server.js` handles `EADDRINUSE` with a clear console message and `process.exit(1)`. | Within a single process, **40 parallel POSTs** (`regression.test.js`) and **30 parallel live POSTs** (`live-api-suite.cjs` on port 5000) all returned `201` with **100% unique IDs persisted on disk** and valid JSON (`all201: true`, `uniqueIds: true`, `allPersistedOnDisk: true`). Multi-process limitation remains documented by design (JSON-file storage scope). |
| **R-03** | **Cold-start `ensureDataFile()` race** — two simultaneous first-run requests (or an unawaited `ensureDataFile()` call during app setup) could both decide the data file is missing and overwrite each other's seed/existing data | Never observed in real runs (file already existed or seed completed before traffic); identified as a theoretical race in original code (floating `ensureDataFile()` promise in `app.js` without `wx` flag or deduplication). | **Hardened:** `ensureDataFile()` uses exclusive `fs.writeFile(..., { flag: 'wx' })` (atomic create-only — never overwrites an existing file, ignores `EEXIST`), deduplicates concurrent callers per resolved `dataFile` path via `initPromises` Map, is called lazily and awaited inside `readAll()`, and is explicitly **awaited** in `server.js` before `app.listen()`. The floating `ensureDataFile()` call in `app.js` was removed. | Unit/regression tests create fresh temp directories and start 40 parallel POSTs immediately on boot — all read consistent seeded/created state (`regression.test.js` 40 parallel POSTs PASS). Restart persistence test confirmed existing data file was never re-seeded or overwritten on restart. |
| **R-04** | **Windows antivirus / Windows Search indexer transient file locks** causing `EPERM`, `EBUSY` or `EACCES` during atomic `fs.rename(tempFile, dataFile)` | Zero `EPERM`/`EBUSY`/`EACCES` rename failures occurred across hundreds of writes in our test runs on this machine. Listed as a known Windows filesystem risk reviewed by inspection. | **Hardened:** `writeAllInternal` writes to a unique temp name (`${dataFile}.${process.pid}.${Date.now()}.${tempFileCounter}.tmp`), retries `rename` up to **3 attempts** with linear backoff (`50ms * attempt`) **only** on `EPERM`/`EBUSY`/`EACCES`, rethrows non-transient or final-attempt errors (surfaced cleanly as 500), and removes leftover temp files in `finally` (`fs.rm(..., { force: true }).catch(() => {})`). | Exercised implicitly across all API integration tests, 40-way concurrency test, live API suite, and E2E runs — zero orphaned `.tmp` files and zero 500s on healthy disk writes. |
| **R-05** | **React `<StrictMode>` dev double-mount** causes two initial `fetchAll()` pairs on page load in Vite dev mode — might be mistaken for a duplicate-fetch bug, and naive test mocks keyed on global GET count can fire on the wrong pair | **Expected React 19 development behavior, not a bug.** StrictMode intentionally double-invokes mount effects in development only (`main.jsx` keeps `<StrictMode>`); production builds mount once. We observed this while building deterministic repros (two initial GETs instead of one). | **Handled correctly in code & tests:** `useExpenses` cleanup increments `latestRequestIdRef.current` on unmount, so the first (discarded) mount's in-flight requests are invalidated and cannot overwrite the second mount's results. Test harness guidance documented: arm route override queues **after** initial mount settles (`sleep(300)` after `.stat-card` appears), never key mocks by global GET ordinal, and match API routes by `url.pathname.startsWith('/api/')` (never `'**/api/**'`, which also matches Vite's `/src/api/expenseApi.js` module request!). | Section B (`BUG-08`) and Section A of `post-fix-browser.cjs` pass deterministically under StrictMode with 0 page errors and no cross-request contamination. |

---

## 7. Verified-Safe Checks (Reviewed & Tested — NOT Bugs)

Each item below was actively probed for a suspected vulnerability or defect and **behaved safely**. None of these are bugs; they are recorded here to demonstrate systematic coverage without inflating the bug count.

| # | Security / robustness / UX check | Probe performed | Actual observed result | Classification |
|---|---|---|---|---|
| 1 | **Malformed JSON body** | `POST /api/expenses` with `Content-Type: application/json` and raw body `{"title": "Broken JSON", "amount": 10,` or `{broken` | `400` `{ "message": "Invalid JSON payload in request body." }` — no HTML error page, no stack trace, server stays up | Verified safe |
| 2 | **Non-object JSON bodies (array, `null`) and `text/plain` content type** | `POST` body `[1, 2, 3]`, body `'null'`, and `Content-Type: text/plain` body `'hello'` | All return `400` `{ "message": "Validation failed. Please fix the highlighted fields.", "errors": { "body": "Request body must be a valid JSON object." } }` | Verified safe |
| 3 | **Oversized request body (DoS guard)** | `POST` body > `100kb` (120 KB string field) | `413` `{ "message": "Request payload is too large." }` via `express.json({ limit: '100kb' })` + `entity.too.large` handler | Verified safe |
| 4 | **Mass assignment / client-controlled metadata** | `POST` with `"id": "attacker-controlled-id"`, `"createdAt": "2000-01-01T00:00:00.000Z"`, `"updatedAt": ...`, `"isAdmin": true` / `"role": "admin"` | `201`, but `idNotHacked: true` (fresh `randomUUID`), `createdAtGenerated: true` (server timestamp), `isAdminAbsent: true` / `extraPropStripped: true` — only whitelisted `value` keys spread into record | Verified safe |
| 5 | **Path traversal via `:id`** | `GET /api/expenses/..%2F..%2Fpackage.json` | `404` `{ "message": "Expense not found with the given ID." }` — ID only used for in-memory array `.find()`, never interpolated into a file path | Verified safe |
| 6 | **Prototype pollution (`__proto__`)** | Payloads containing `__proto__` keys / `constructor` probes reviewed against validation & object spread (`{ ...value }` where `value` is a fixed-key object literal `{ title, amount, category, date, description }`) | No dynamic key copying from `req.body`; sanitized `value` has fixed literal keys only — `Object.prototype` not polluted (covered by mass-assignment tests) | Verified safe |
| 7 | **Unsupported HTTP methods (`PATCH`) and unknown API routes** | `PATCH /api/expenses`, `GET /api/nonexistent` | Both return `404` JSON `{ message: "API endpoint not found: ..." }` (Express 5 does not fall through to HTML 404 for `/api` due to explicit `app.use('/api', ...)` handler) | Verified safe |
| 8 | **Corrupted / truncated `expenses.json` on disk** | Wrote `'[{"id":"broken"'` (invalid truncated JSON) to an isolated `EXPENSES_DATA_FILE` and called `GET /api/expenses` | Returned generic `500` `{ "message": "Internal server error while processing your request." }` (no stack trace, path, or raw parse error leaked to client), Express process **stayed alive** and served subsequent requests once file restored | Verified safe |
| 9 | **Reflected / Stored XSS via expense `title` and `description`** | Live `POST` with title `<img src=x onerror="window.__xss=1">` and description `<script>window.__xss2=1</script>`, then rendered on Dashboard Recent table and filtered Transactions view in real Microsoft Edge (`post-fix-browser.cjs` Section I) | Rendered **literally as text** (`recentFirstTitle === xssTitle`, `renderedTitle === xssTitle`, `renderedDesc === xssDesc`), `window.__xss` and `window.__xss2` **undefined**, **0** `img[src="x"]` elements, **0** injected `<script>` elements. React's default text escaping prevents HTML injection; no `dangerouslySetInnerHTML` is used for user content. Probe deleted (`200`). | Verified safe |
| 10 | **Modal Save button reachability on tiny / landscape screens** | Measured bounding boxes at `844×390` (landscape phone) and `320×568` (narrow phone) and `360×640` (`layout-audit.cjs` and `repro-layout-edge.cjs` re-checks) | Modal body scrolls internally; **Save** button reachable via scrolling with **0px horizontal overflow** (`document.documentElement.scrollWidth <= window.innerWidth`); category 3×3 tiles remain clean at `360px` | Verified safe |
| 11 | **ReDoS / regex injection via search input** | Search with regex metacharacters (`.*`, `[`, `(`, `(` unbalanced) in `search` query and `#filter-search` | Search uses plain `String.prototype.toLowerCase().includes(term)` — **no `new RegExp(userInput)` anywhere** in search path, so regex syntax errors and catastrophic backtracking (ReDoS) are structurally impossible | Verified safe |
| 12 | **Input mutation side effects in client helpers** | `filterExpenses` / `sortExpenses` / `queryExpenses` / `sortByNewest` unit tests pass frozen/input arrays and verify input reference is unchanged | Helpers return new arrays (`filter`, `[...arr].sort(...)`) — never `.sort()` in place on props or state | Verified safe |
| 13 | **Graceful shutdown & port-in-use behavior** | Inspected `server.js` and ran live processes repeatedly | `SIGINT`/`SIGTERM` handlers call `server.close()` (letting in-flight responses finish) with a 5s unref'd force-exit safety timer; `EADDRINUSE` prints clear actionable message and exits with code 1 instead of throwing raw stack | Verified safe |

---

## 8. Consolidated Post-Fix Verification Results

Every suite below was run on the **final refactored code** after all fixes.

| Suite / Command | Working directory / script | Result | Details |
|---|---|---|---|
| **Backend unit + integration tests** (`npm test`) | `backend` (`node --test tests/*.test.js`) | **28/28 PASS, 0 fail** (~4.79s) | `api.test.js` 10/10, `regression.test.js` 11/11, `units.test.js` 7/7. All use isolated `EXPENSES_DATA_FILE` temp dirs (never touch real `expenses.json`). |
| **Frontend unit tests** (`npm test`) | `frontend` (`node --test tests/*.test.js`) | **28/28 PASS, 0 fail** (~1.68s) | `expenseFilters.test.js` 7/7, `analytics.test.js` 4/4, `validation.test.js` 6/6, `money-formatters.test.js` 5/5, `expenseApi.test.js` 6/6. |
| **Production build** (`npm run build`) | `frontend` (`vite build`) | **SUCCESS** (16.68s) | Vite `7.3.8`, **2285 modules transformed**; `dist/index.html` 1.42 kB, `index.css` 44.38 kB (gzip 9.32 kB), `index.js` 294.01 kB (gzip 90.15 kB). Zero warnings/errors. |
| **Unused import / require sweep** | `review/check-unused-imports.cjs` (static scan of 46 backend + frontend source files) | **0 unused imports/requires** | Found and removed 1 leftover unused `sendError` require in `expenseController.js`; re-ran backend tests → still 28/28. |
| **Live API suite** | `review/live-api-suite.cjs` against `http://localhost:5000` | **ALL PASS** | All 7 endpoints, CRUD + analytics deltas after POST/PUT/DELETE, 14+ validation/malformed 400s, 413, 404 routes & methods, CORS allow/deny + security headers, mass assignment, 30 parallel POSTs, canonical 32 restored. Evidence: `live-api-evidence.json`. |
| **Live query & parity checks** | `review/live-queries-verify.cjs` | **ALL PASS** | Description-only search (`Weekend` → probe found via description), category + amount sort `[3120, 2840.5, 2690]`, date asc sort non-decreasing, exact paise delete delta `199.99`, client/server filter-sort `identicalOrder: true`. Evidence: `live-queries-evidence.json`. |
| **Real restart persistence** | `review/live-restart-persistence.cjs` | **PASS** | Killed PID 2656 (`confirmedOffline: true`), started new PID 28336, marker `GET` 200, totals `130749.6` / `34` unchanged across restart, 404 delete mtime unchanged, `"Movie"` leftover cleaned up, canonical 32 restored. Evidence: `restart-persistence-evidence.json`. |
| **Post-fix Edge browser verification** | `review/post-fix-browser.cjs` (Microsoft Edge, sections A–K) | **49/49 checks PASS** | Covers post-fix verification for all 13 bugs (sections A–G + I–K + regression assertions) plus XSS, request timeout/abort in real browser, search/filters/sort parity, delete confirmation, 6/12-month analytics, and mobile 360×640 / 390×844 layouts. **0 uncaught page errors**. Evidence: `post-fix-browser-evidence.json`. |
| **Pre-existing full E2E suite** | `e2e/run-e2e.cjs` (Microsoft Edge against live servers) | **10/10 test groups PASS** | Dashboard KPIs/charts/tables vs API, chart hover tooltips, form validation & POST, search/category/date/sort/empty state, UI edit persisted via GET, delete Cancel/Confirm, analytics summary & 6/12m toggle, responsive layouts (1440, 820, 390, 360 with 0px overflow), true empty-DB states & CTAs, offline error screen & Retry recovery. The 4 `net::ERR_FAILED` console messages are from the intentional offline-network-block test (expected). Restored original 32 records and regenerated all 12 gallery screenshots in `screenshots/`. |
| **Layout audit** | `e2e/layout-audit.cjs` | **8/8 checks PASS** | Theme tokens (`bodyBg rgb(244, 246, 251)`, `cardBg rgb(255, 255, 255)`, `cardRadius 18px`, gradient `.sidebar-add-btn`), stat-card non-overlap, layout collision & bottom-nav clearance checks at **1440×900**, **820×1180**, **768×1024**, **390×844**, **360×740**, and modal scroll + Save reachability on **360×640**. |
| **Postman collection execution** | `SmartSpend.postman_collection.json` via `review/verify-postman.cjs` | **15/15 requests, 30/30 assertions PASS** | Executed in order with embedded `pm.test` scripts against live API. `expenseId` auto-capture verified. DB back to canonical 32 afterwards. Evidence: `postman-collection-evidence.json`. |

### Final live state confirmed after all verification

- **Backend `/api/health`:** `200` `{"status":"ok","service":"SmartSpend API"}` on port `5000` (PID `28336`, new code).
- **Frontend dev server:** `200` on `http://localhost:5173`.
- **`backend/data/expenses.json` (and `/api/analytics/summary`):**
  - `transactionCount`: **32**
  - `totalExpenses`: **130217.5** (`₹1,30,217.5`)
  - `currentMonthExpenses`: **24079.5** (`₹24,079.5`)
  - `previousMonthExpenses`: **27150** (`₹27,150`)
  - `categorySummary` length: **9**
  - `topCategory`: `{ "category": "Rent", "total": 86000, "count": 6, "percentage": 66.04 }`
