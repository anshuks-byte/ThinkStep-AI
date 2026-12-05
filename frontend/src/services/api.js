const RAW_API_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5001'
).trim();

export const API_BASE_URL = RAW_API_URL
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '');

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN_ERROR', isNetworkError = false, isTimeout = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.isNetworkError = isNetworkError;
    this.isTimeout = isTimeout;
  }
}

async function requestJson(path, { method = 'GET', body, timeoutMs = 25000 } = {}) {
  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json')
      ? await response.json().catch(() => null)
      : null;

    if (!response.ok) {
      const errorObj = payload?.error || {};
      throw new ApiError(
        errorObj.message || `Request failed with status ${response.status}.`,
        {
          status: response.status,
          code: errorObj.code || `HTTP_${response.status}`,
        }
      );
    }

    return payload;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error?.name === 'AbortError') {
      throw new ApiError(
        'The request timed out while waiting for the backend server.',
        { status: 0, code: 'REQUEST_TIMEOUT', isNetworkError: true, isTimeout: true }
      );
    }
    throw new ApiError(
      'Unable to reach the ThinkStep AI backend. Check your connection or wait if the server is waking up.',
      { status: 0, code: 'NETWORK_ERROR', isNetworkError: true }
    );
  } finally {
    clearTimeout(timerId);
  }
}

export function fetchHealth() {
  return requestJson('/api/health', { timeoutMs: 65000 });
}

export function fetchConcept() {
  return requestJson('/api/concept', { timeoutMs: 65000 });
}

export function startSession() {
  return requestJson('/api/session/start', {
    method: 'POST',
    timeoutMs: 65000,
  });
}

export function submitTutorMessage({ sessionId, message }) {
  return requestJson('/api/tutor/message', {
    method: 'POST',
    body: { sessionId, message },
    timeoutMs: 45000,
  });
}

export function requestSolution({ sessionId }) {
  return requestJson('/api/tutor/solution', {
    method: 'POST',
    body: { sessionId },
    timeoutMs: 45000,
  });
}
