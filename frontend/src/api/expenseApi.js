/**
 * Thin API client for communicating with the Express REST backend.
 * Uses relative '/api' URLs which Vite proxies to http://localhost:5000 in development.
 * In production (vite preview or any static host), set VITE_API_URL if hosted separately.
 */
const BASE_URL = (import.meta.env?.VITE_API_URL || '/api').replace(/\/$/, '');

// Abort requests that hang longer than 15s so the UI never spins forever on a dead socket.
export const DEFAULT_TIMEOUT_MS = 15000;

/**
 * Custom error class carrying HTTP status and field-level validation errors.
 */
export class ApiError extends Error {
  constructor(message, status, errors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

/**
 * Performs a JSON HTTP request with:
 *  - AbortController timeout (default 15s, configurable per call)
 *  - Optional caller-provided AbortSignal forwarding
 *  - Consistent ApiError mapping for network failures, timeouts and HTTP error bodies
 */
export async function request(endpoint, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const { signal: externalSignal, headers: customHeaders, ...restOptions } = options;
  const controller = new AbortController();

  const forwardExternalAbort = () => controller.abort(externalSignal?.reason);
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener('abort', forwardExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(`${BASE_URL}${endpoint}`, {
      ...restOptions,
      signal: controller.signal,
      headers: {
        ...(restOptions.body ? { 'Content-Type': 'application/json' } : {}),
        ...(customHeaders || {}),
      },
    });
  } catch (networkErr) {
    if (networkErr?.name === 'AbortError') {
      if (externalSignal?.aborted) {
        throw new ApiError('The request was cancelled.', 0);
      }
      throw new ApiError(
        'The request timed out. Please check your connection and try again.',
        0
      );
    }
    throw new ApiError(
      'Cannot reach the server. Please make sure the backend is running on port 5000.',
      0
    );
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', forwardExternalAbort);
    }
  }

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new ApiError('Unexpected response from the server.', response.status);
    }
  }

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Request failed with status ${response.status}.`,
      response.status,
      data?.errors || null
    );
  }

  return data;
}

export const expenseApi = {
  getExpenses: (params = {}, timeoutMs) => {
    const query = new URLSearchParams(params).toString();
    return request(`/expenses${query ? `?${query}` : ''}`, {}, timeoutMs);
  },

  getExpense: (id, timeoutMs) =>
    request(`/expenses/${encodeURIComponent(id)}`, {}, timeoutMs),

  createExpense: (payload, timeoutMs) =>
    request(
      '/expenses',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      timeoutMs
    ),

  updateExpense: (id, payload, timeoutMs) =>
    request(
      `/expenses/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      timeoutMs
    ),

  deleteExpense: (id, timeoutMs) =>
    request(
      `/expenses/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
      },
      timeoutMs
    ),

  getAnalyticsSummary: (timeoutMs) => request('/analytics/summary', {}, timeoutMs),

  healthCheck: (timeoutMs) => request('/health', {}, timeoutMs),
};
