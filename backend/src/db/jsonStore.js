const fs = require('fs/promises');
const path = require('path');
const { buildSeedExpenses } = require('../seedData');

/**
 * JSON file store (local development / automated tests).
 *
 * - Automatic initialization + seeding on first run (race-safe exclusive creation)
 * - In-process serialized write queue to prevent concurrent write corruption
 * - Atomic writes (write to unique temp file, then rename)
 * - Bounded retry for transient Windows EPERM/EBUSY rename locks and temp-file cleanup
 * - No-op mutations (e.g. 404 updates/deletes) never rewrite or touch the data file
 *
 * Note: the write queue coordinates a single Node.js process. Run one backend instance
 * per data file when using JSON persistence.
 */

// Allow overriding the data file path dynamically (useful for isolated automated tests)
function getPaths() {
  const dataFile = process.env.EXPENSES_DATA_FILE
    ? path.resolve(process.env.EXPENSES_DATA_FILE)
    : path.join(__dirname, '..', '..', 'data', 'expenses.json');
  return { dataFile, dataDir: path.dirname(dataFile) };
}

// Promise chain that serializes all write operations in this process
let writeQueue = Promise.resolve();

// Deduplicates concurrent cold-start ensureDataFile() calls per resolved data file path
const initPromises = new Map();
let tempFileCounter = 0;

/**
 * Ensures the data directory and JSON file exist. Seeds demo data only on first creation.
 * Uses exclusive 'wx' creation so even two racing callers can never overwrite an existing file.
 */
function ensureDataFile() {
  const { dataFile, dataDir } = getPaths();

  if (initPromises.has(dataFile)) {
    return initPromises.get(dataFile);
  }

  const initPromise = (async () => {
    await fs.mkdir(dataDir, { recursive: true });
    try {
      await fs.writeFile(dataFile, JSON.stringify(buildSeedExpenses(), null, 2), {
        encoding: 'utf8',
        flag: 'wx',
      });
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
    }
  })();

  initPromises.set(dataFile, initPromise);
  const clearInit = () => {
    if (initPromises.get(dataFile) === initPromise) {
      initPromises.delete(dataFile);
    }
  };
  initPromise.then(clearInit, clearInit);
  return initPromise;
}

/**
 * Reads all expenses from disk. Returns an array.
 */
async function readAll() {
  const { dataFile } = getPaths();
  await ensureDataFile();
  try {
    const raw = await fs.readFile(dataFile, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('Expense data file must contain a JSON array');
    }
    return parsed;
  } catch (err) {
    // Surface a descriptive error so the global error handler can log it cleanly
    err.message = `Failed to read expenses data: ${err.message}`;
    throw err;
  }
}

/**
 * Finds a single expense by ID (or returns null when not found).
 */
async function getExpenseById(id) {
  const expenses = await readAll();
  return expenses.find((item) => item.id === id) || null;
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Atomically writes the full expenses array to disk.
 * Retries transient Windows antivirus/indexer rename locks (EPERM/EBUSY/EACCES)
 * and always removes orphaned temp files in `finally`.
 */
async function writeAllInternal(expenses) {
  const { dataFile } = getPaths();
  tempFileCounter += 1;
  const tempFile = `${dataFile}.${process.pid}.${Date.now()}.${tempFileCounter}.tmp`;
  const payload = JSON.stringify(expenses, null, 2);

  try {
    await fs.writeFile(tempFile, payload, 'utf8');

    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await fs.rename(tempFile, dataFile);
        return;
      } catch (err) {
        const isTransientLock = ['EPERM', 'EBUSY', 'EACCES'].includes(err.code);
        if (!isTransientLock || attempt === maxAttempts) {
          throw err;
        }
        await delay(50 * attempt);
      }
    }
  } finally {
    await fs.rm(tempFile, { force: true }).catch(() => {});
  }
}

/**
 * Enqueues a read-modify-write operation so concurrent requests never lose data.
 * `mutator` receives the current array and returns { next, result, changed? }.
 * When `changed === false` (e.g. missing ID on update/delete), disk is left untouched.
 */
function enqueueMutation(mutator) {
  const task = writeQueue.then(async () => {
    const current = await readAll();
    const { next, result, changed = true } = mutator(current);
    if (changed) {
      await writeAllInternal(next);
    }
    return result;
  });

  // Keep the queue alive even if this particular task rejects
  writeQueue = task.catch(() => {});
  return task;
}

/**
 * Creates and persists a new expense (returns a new array; never mutates input in place).
 */
function createExpense(data) {
  return enqueueMutation((expenses) => {
    if (expenses.some((item) => item.id === data.id)) {
      throw new Error(`Expense with ID ${data.id} already exists.`);
    }
    return { next: [...expenses, data], result: data };
  });
}

/**
 * Updates an existing expense by id (merges validated fields and timestamps).
 */
function updateExpense(id, updates) {
  return enqueueMutation((expenses) => {
    const index = expenses.findIndex((item) => item.id === id);
    if (index === -1) {
      return { next: expenses, result: null, changed: false };
    }
    const updated = { ...expenses[index], ...updates, id };
    const next = [...expenses];
    next[index] = updated;
    return { next, result: updated };
  });
}

/**
 * Deletes an expense by id and returns the removed record (or null if missing).
 */
function deleteExpense(id) {
  return enqueueMutation((expenses) => {
    const index = expenses.findIndex((item) => item.id === id);
    if (index === -1) {
      return { next: expenses, result: null, changed: false };
    }
    const removed = expenses[index];
    const next = expenses.filter((item) => item.id !== id);
    return { next, result: removed };
  });
}

async function close() {
  // no-op for file store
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
