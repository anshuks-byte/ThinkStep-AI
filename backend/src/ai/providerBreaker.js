const MIN_COOLDOWN_MS = 5000;
const MAX_COOLDOWN_MS = 60 * 60 * 1000;

export function parseRetryAfterMs({ headers = null, errorMessage = '', defaultMs = 60000, now = Date.now() } = {}) {
  const clamp = (ms) => Math.min(Math.max(ms, MIN_COOLDOWN_MS), MAX_COOLDOWN_MS);

  const readHeader = (name) => {
    if (!headers) return null;
    if (typeof headers.get === 'function') {
      return headers.get(name) || headers.get(name.toLowerCase());
    }
    const target = name.toLowerCase();
    for (const [k, v] of Object.entries(headers)) {
      if (k.toLowerCase() === target) {
        return v;
      }
    }
    return null;
  };

  // 1. Standard Retry-After header (delta-seconds or HTTP-date)
  const retryAfter = readHeader('retry-after');
  if (retryAfter) {
    const seconds = Number(String(retryAfter).trim());
    if (Number.isFinite(seconds) && seconds > 0) {
      return clamp(Math.ceil(seconds * 1000));
    }
    const targetDate = Date.parse(String(retryAfter));
    if (Number.isFinite(targetDate) && targetDate > now) {
      return clamp(targetDate - now);
    }
  }

  // 2. X-RateLimit-Reset header (epoch seconds or epoch milliseconds)
  const resetHeader = readHeader('x-ratelimit-reset');
  if (resetHeader) {
    const num = Number(String(resetHeader).trim());
    if (Number.isFinite(num) && num > 0) {
      const resetMs = num > 1e12 ? num : num * 1000;
      if (resetMs > now) {
        return clamp(resetMs - now);
      }
    }
  }

  // 3. Message-embedded reset hints (e.g., "Please retry in 38m13s" or "retry in 42.5s")
  if (typeof errorMessage === 'string' && errorMessage.length > 0) {
    const minSecMatch = errorMessage.match(/retry\s+in\s+(?:(\d+)\s*m)?\s*(\d+(?:\.\d+)?)\s*s/i);
    if (minSecMatch) {
      const mins = Number(minSecMatch[1] || 0);
      const secs = Number(minSecMatch[2] || 0);
      const totalMs = Math.ceil((mins * 60 + secs) * 1000);
      if (totalMs > 0) {
        return clamp(totalMs);
      }
    }
  }

  return clamp(defaultMs);
}

export class ProviderCircuitBreaker {
  constructor({
    providers = ['gemini', 'openrouter'],
    defaultCooldownMs = 60000,
    transientCooldownMs = 30000,
    failureThreshold = 2,
  } = {}) {
    this.defaultCooldownMs = defaultCooldownMs;
    this.transientCooldownMs = transientCooldownMs;
    this.failureThreshold = failureThreshold;
    this.circuits = new Map();

    for (const name of providers) {
      this.circuits.set(name, {
        state: 'CLOSED',
        cooldownUntil: 0,
        consecutiveFailures: 0,
        lastErrorCode: null,
      });
    }
  }

  ensureEntry(providerName) {
    if (!this.circuits.has(providerName)) {
      this.circuits.set(providerName, {
        state: 'CLOSED',
        cooldownUntil: 0,
        consecutiveFailures: 0,
        lastErrorCode: null,
      });
    }
    return this.circuits.get(providerName);
  }

  canAttempt(providerName, now = Date.now()) {
    const entry = this.ensureEntry(providerName);
    if (entry.state === 'OPEN') {
      if (now >= entry.cooldownUntil) {
        entry.state = 'HALF_OPEN';
        return true;
      }
      return false;
    }
    return true;
  }

  recordSuccess(providerName) {
    const entry = this.ensureEntry(providerName);
    entry.state = 'CLOSED';
    entry.cooldownUntil = 0;
    entry.consecutiveFailures = 0;
    entry.lastErrorCode = null;
  }

  recordFailure(providerName, { code = 'AI_SERVICE_ERROR', retryAfterMs = null, now = Date.now() } = {}) {
    const entry = this.ensureEntry(providerName);
    entry.lastErrorCode = code;
    entry.consecutiveFailures += 1;

    if (code === 'AI_QUOTA_EXCEEDED') {
      const duration = retryAfterMs || this.defaultCooldownMs;
      entry.state = 'OPEN';
      entry.cooldownUntil = now + duration;
      return;
    }

    if (code === 'AI_AUTH_ERROR') {
      entry.state = 'OPEN';
      entry.cooldownUntil = now + Math.max(this.defaultCooldownMs, 5 * 60 * 1000);
      return;
    }

    if (entry.state === 'HALF_OPEN' || entry.consecutiveFailures >= this.failureThreshold) {
      entry.state = 'OPEN';
      entry.cooldownUntil = now + (retryAfterMs || this.transientCooldownMs);
    }
  }

  getStatus(now = Date.now()) {
    const status = {};
    for (const [name, entry] of this.circuits.entries()) {
      const remainingMs = entry.state === 'OPEN' ? Math.max(0, entry.cooldownUntil - now) : 0;
      const effectiveState =
        entry.state === 'OPEN' && remainingMs === 0 ? 'HALF_OPEN' : entry.state;
      status[name] = {
        state: effectiveState,
        cooldownRemainingMs: remainingMs,
        consecutiveFailures: entry.consecutiveFailures,
        lastErrorCode: entry.lastErrorCode,
      };
    }
    return status;
  }
}
